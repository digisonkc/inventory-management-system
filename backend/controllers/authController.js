// Required modules
const { Op } = require("sequelize");
const { User, activityLog } = require("../models");
require("dotenv").config();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// Helper function to log activities
const logActivity = async (userId, action, details) => {
    try {
        await activityLog.create({
            userId: userId,
            action: action,
            details: details,
            timestamp: new Date()
        });
    } catch (error) {
        console.error("Error logging activity:", error);
    }
};

// User registration (open for first admin, then admin-only)
const register = async (req, res) => {
    console.log("User registration:", req.body);
    
    try {
        const { username, email, password, role = 'employee' } = req.body;
        
        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({
                success: false, 
                message: "Please enter all required fields (username, email, password)!"
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address!"
            });
        }

        // Password validation
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters long!"
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({
            where: {
                [Op.or]: [
                    { email: email },
                    { username: username }
                ]
            }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false, 
                message: "User with this email or username already exists!"
            });
        }

        // Check if this is the first user (make them admin)
        const userCount = await User.count();
        const userRole = userCount === 0 ? 'admin' : role;

        // Hash password
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        const newUser = await User.create({
            username: username,
            email: email,
            password: hashedPassword,
            role: userRole,
            isActive: true
        });

        // Log activity
        await logActivity(newUser.id, "USER_REGISTERED", `User registered: ${username} (${userRole})`);

        // Return user data without password
        const { password: _, ...userWithoutPassword } = newUser.toJSON();

        return res.status(201).json({
            success: true,
            message: "User registered successfully!",
            user: userWithoutPassword
        });

    } catch (error) {
        console.error("Registration error:", error);
        return res.status(500).json({
            success: false,
            message: "Registration failed",
            error: error.message
        });
    }
};

// User login
const login = async (req, res) => {
    console.log("User login attempt:", req.body.email);
    
    try {
        const { email, password } = req.body;
        
        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please enter both email and password!"
            });
        }

        // Find user by email
        const user = await User.findOne({
            where: { email: email }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Check if user is active
        // if (!user.isActive) {
        //     return res.status(401).json({
        //         success: false,
        //         message: "Your account has been deactivated. Please contact administrator."
        //     });
        // }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Update last login
        await user.update({
            lastLogin: new Date()
        });

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role,
                username: user.username 
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
        );

        // Log activity
        await logActivity(user.id, "USER_LOGIN", `User logged in: ${user.username}`);

        // Return success response
        return res.status(200).json({
            success: true,
            message: "Login successful!",
            token: token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                lastLogin: user.lastLogin
            }
        });

    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({
            success: false,
            message: "Login failed",
            error: error.message
        });
    }
};

// Get user profile
const getProfile = async (req, res) => {
    console.log("Getting profile for user:", req.user.id);
    
    try {
        const user = await User.findByPk(req.user.id, {
            attributes: { exclude: ['password'] }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile retrieved successfully",
            user: user
        });

    } catch (error) {
        console.error("Profile error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get profile",
            error: error.message
        });
    }
};

// Update user profile
const updateProfile = async (req, res) => {
    console.log("Updating profile for user:", req.user.id);
    
    try {
        const { username, email, currentPassword, newPassword } = req.body;
        
        const user = await User.findByPk(req.user.id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // If updating email or username, check for conflicts
        if (email || username) {
            const existingUser = await User.findOne({
                where: {
                    id: { [Op.ne]: req.user.id },
                    [Op.or]: [
                        ...(email ? [{ email: email }] : []),
                        ...(username ? [{ username: username }] : [])
                    ]
                }
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "Email or username already exists!"
                });
            }
        }

        // If changing password, verify current password
        if (newPassword) {
            if (!currentPassword) {
                return res.status(400).json({
                    success: false,
                    message: "Current password is required to set new password!"
                });
            }

            const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
            if (!isCurrentPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message: "Current password is incorrect!"
                });
            }

            if (newPassword.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: "New password must be at least 6 characters long!"
                });
            }
        }

        // Prepare update data
        const updateData = {};
        if (username) updateData.username = username;
        if (email) updateData.email = email;
        if (newPassword) {
            const salt = await bcrypt.genSalt(12);
            updateData.password = await bcrypt.hash(newPassword, salt);
        }

        // Update user
        const updatedUser = await user.update(updateData);

        // Log activity
        await logActivity(user.id, "PROFILE_UPDATED", `Profile updated: ${user.username}`);

        // Return updated user without password
        const { password: _, ...userWithoutPassword } = updatedUser.toJSON();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully!",
            user: userWithoutPassword
        });

    } catch (error) {
        console.error("Profile update error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update profile",
            error: error.message
        });
    }
};

// Change password (separate endpoint)
const changePassword = async (req, res) => {
    console.log("Changing password for user:", req.user.id);
    
    try {
        const { currentPassword, newPassword } = req.body;
        
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Both current and new password are required!"
            });
        }

        const user = await User.findByPk(req.user.id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // Verify current password
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect!"
            });
        }

        // Validate new password
        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 6 characters long!"
            });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Update password
        await user.update({ password: hashedPassword });

        // Log activity
        await logActivity(user.id, "PASSWORD_CHANGED", `Password changed for user: ${user.username}`);

        return res.status(200).json({
            success: true,
            message: "Password changed successfully!"
        });

    } catch (error) {
        console.error("Change password error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to change password",
            error: error.message
        });
    }
};

// Refresh token
const refreshToken = async (req, res) => {
    console.log("Refreshing token");
    
    try {
        // For now, just return a success message
        // You can implement JWT refresh logic here
        return res.status(200).json({
            success: true,
            message: "Token refresh endpoint - implement JWT refresh logic"
        });

    } catch (error) {
        console.error("Refresh token error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to refresh token",
            error: error.message
        });
    }
};

// Forgot password
const forgotPassword = async (req, res) => {
    console.log("Forgot password request");
    
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required!"
            });
        }

        // For now, just return a success message
        // You can implement email sending logic here
        return res.status(200).json({
            success: true,
            message: "Password reset instructions sent to email (implement email logic)"
        });

    } catch (error) {
        console.error("Forgot password error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to process forgot password",
            error: error.message
        });
    }
};

// Reset password
const resetPassword = async (req, res) => {
    console.log("Reset password request");
    
    try {
        const { token, password } = req.body;
        
        if (!token || !password) {
            return res.status(400).json({
                success: false,
                message: "Token and password are required!"
            });
        }

        // For now, just return a success message
        // You can implement token verification and password reset logic here
        return res.status(200).json({
            success: true,
            message: "Password reset successful (implement reset logic)"
        });

    } catch (error) {
        console.error("Reset password error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to reset password",
            error: error.message
        });
    }
};

// Logout (optional - mainly for activity logging)
const logout = async (req, res) => {
    console.log("User logout:", req.user.id);
    
    try {
        // Log activity
        await logActivity(req.user.id, "USER_LOGOUT", `User logged out: ${req.user.username}`);

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });

    } catch (error) {
        console.error("Logout error:", error);
        return res.status(500).json({
            success: false,
            message: "Logout failed",
            error: error.message
        });
    }
};


module.exports = {
    register,
    login,
    getProfile,
    updateProfile,
    changePassword,   
    refreshToken,      
    logout,
    forgotPassword,   
    resetPassword,     
};
