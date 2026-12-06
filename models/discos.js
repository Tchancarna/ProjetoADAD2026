const mongoose = require("mongoose");

const {Schema} =  mongoose;

const discoSchema = new Schema({
    name:{
        type: String,
        required: true
    },
    description:{
        type: String,
        required: true
    },
    price:{
        type: Number,
        required: true
    },
    image:{
        type: String,
        required: true
    },
}, {timestamps:true});

const discos = mongoose.model("discos", discoSchema);


module.exports = {
    discos,
    discoSchema,
}; 