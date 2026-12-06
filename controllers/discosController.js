const {discos: discosModel} = require("../models/discos");

const discosController = {

    create: async(req, res)=> {
        try{
            const discos = {
                name: req.body.name,
                description: req.body.description,
                price: req.body.price,
                image: req.body.image,
            };

            const response = await discosModel.create(discos);
            res.status(201).json({response, msg:"disco criado com sucesso!"});

        } catch(error){
            console.log(error)
        }
    },

    getAll: async(req, res) =>{
        try{
           // const discos = await discosModel.find();

          const alunosCollection = mongoose.connection.db.collection('discosalunos');

            res.json(discos);
        }catch(error){
            console.log(error);
        }
    },
    get: async (req, res)=>{
        try{
            const id = req.params.id;
            const discos = await discosModel.findById(id);

            if(!discos){
                res.status(404).json({msg:"disco não encontrado!"});
                return;
            }

            res.json(discos);

        } catch(error) { 
            console.log(error)
        }
    },
    delete: async(req,res)=>{
        try{
            const id = req.params.id;
            const discos = await discosModel.findById(id);

            if(!discos){
                res.status(404).json({msg:"disco não encontrado!"});
                return;
            }

            const deletediscos= await discosModel.findByIdAndDelete(id);
            
            res
            .status(200)
            .json({deletediscos, msg: "disco excluido com sucesso!"});

        }catch(error){
            console.log(error)
        }
    },

   update: async(req, res)=>{
    const id = req.params.id;

    const discos = {
        name: req.body.name,
        description: req.body.description,
        price: req.body.price,
        image: req.body.image
    };

    const updatediscos = await discosModel.findByIdAndUpdate(id,discos);

     if(!discos){
                res.status(404).json({msg:"disco não encontrado!"});
                return;
            }
        res.status(200).json({discos, msg: "disco atualizado com sucesso!"});
   } 


};

module.exports = discosController;