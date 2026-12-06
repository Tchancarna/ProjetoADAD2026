const express = require("express")
const cors  =  require("cors")
const app =  express()

app.use(cors())

app.use(express.json())

// DB connection
const  conn = require("./db/config");

conn();

// Routers

const routes = require("./routers/router");

app.use("/api", routes);

app.listen(3000, function(){
    console.log("Projecto Final de ADAD!")
})
