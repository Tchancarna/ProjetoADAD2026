const mongoose = require("mongoose");

async function main() {

    try{

        await mongoose.connect('mongodb+srv://tchangby_db_user:GqQyOuX23yPWyiUy@cluster0.8ku3ivw.mongodb.net/');
        console.log("MongoDB conectado!")
        
    } catch(error) {
        console.log(`Erro: ${error}`);
    }
    
}
       

module.exports = main;