const express = require("express"); 
const { connectDB, sequelize } = require("./config/database");
const cors= require("cors");
require("dotenv").config();


const app = express();
app.use(express.json());

app.use(cors({
    credentials: true,
    origin: 'http://localhost:5173'
}));

const PORT = process.env.PORT; 

app.get('/', (req, res) => {
res.send("Welcome ");
});

console.log("🟡 Before registering routes");
console.log("Registering /api/auth route...");
app.use('/api/auth', require("./routes/auth"));
console.log("🟢 After registering routes");


app.use('/api/activity-log', require("./routes/activityLog"));
app.use('/api/dashboard', require("./routes/dashboard"));
app.use('/api/products', require("./routes/products"));
app.use('/api/transactions', require("./routes/transactions"));

const startServer = async () => {
    await connectDB();
    
    await sequelize.sync()
    app.listen(PORT, () =>{
        console.log(`Server is running on port ${PORT}`);
    });
    
};

startServer();