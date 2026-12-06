const bcrypt = require("bcryptjs");
// Importa o bcryptjs, usado para encriptar passwords.

const { User: userModel } = require("../models/users");
// Importa o modelo User com o nome local "userModel".

const sanitize = (user) => {
// Função auxiliar que remove a password antes de enviar o utilizador.

    const obj = user.toObject();
    // Converte o documento do Mongoose num objeto JavaScript normal.

    delete obj.password;
    // Apaga o campo password desse objeto (nunca se envia a password!).

    return obj;
    // Devolve o objeto sem password.
};

const handleError = (res, error) => {
// Função auxiliar que trata todos os erros da mesma maneira,
// para não repetir código em cada função.

    console.log(error);
    // Mostra o erro no terminal.

    if (error.code === 11000) return res.status(409).json({ msg: "Email já registado." });
    // O código 11000 do MongoDB significa "valor duplicado" (email repetido).
    // 409 = "conflito".

    if (["CastError", "ValidationError"].includes(error.name)) {
        return res.status(400).json({ msg: error.message });
        // Id inválido ou dados inválidos: 400.
    }

    res.status(500).json({ msg: "Erro interno do servidor." });
    // Qualquer outro erro: 500.
};

const userController = {
// Objeto com as funções do utilizador.

    create: async (req, res) => {
    // CRIAR utilizador.

        try {
            const { name, email, password } = req.body;
            // Tira do body os 3 campos de uma só vez.

            if (!password) {
                return res.status(400).json({ msg: "A password é obrigatória." });
                // Sem password não dá para continuar (e o bcrypt daria erro).
            }

            const hash = await bcrypt.hash(password, 10);
            // Encripta a password. O 10 é a "força" da encriptação.
            // Assim, nem tu consegues ver a password original na base de dados.

            const user = await userModel.create({ name, email, password: hash });
            // Guarda o utilizador com a password encriptada.

            res.status(201).json({ user: sanitize(user), msg: "utilizador criado com sucesso!" });
            // Responde 201 com o utilizador, sem a password.

        } catch (error) {
            handleError(res, error);
            // Se falhar, usa a função auxiliar.
        }
    },

    getAll: async (req, res) => {
    // LISTAR utilizadores.

        try {
            const users = await userModel.find().select("-password");
            // find() devolve todos. select("-password") exclui o campo password.

            res.json(users);
        } catch (error) {
            handleError(res, error);
        }
    },

    get: async (req, res) => {
    // OBTER um utilizador pelo id.

        try {
            const user = await userModel.findById(req.params.id).select("-password");
            // Procura pelo id, sem devolver a password.

            if (!user) {
                return res.status(404).json({ msg: "utilizador não encontrado!" });
            }

            res.json(user);
        } catch (error) {
            handleError(res, error);
        }
    },

    delete: async (req, res) => {
    // APAGAR utilizador.

        try {
            const user = await userModel.findByIdAndDelete(req.params.id);
            // Procura e apaga.

            if (!user) {
                return res.status(404).json({ msg: "utilizador não encontrado!" });
            }

            res.status(200).json({ user: sanitize(user), msg: "utilizador excluido com sucesso!" });
            // Confirma, mostrando o utilizador apagado (sem password).
        } catch (error) {
            handleError(res, error);
        }
    },

    update: async (req, res) => {
    // ATUALIZAR utilizador.

        try {
            const data = { name: req.body.name, email: req.body.email };
            // Dados novos. Se um campo não foi enviado, fica "undefined".

            if (req.body.password) {
                data.password = await bcrypt.hash(req.body.password, 10);
                // Só se enviarem uma password nova, encriptamo-la e incluímo-la.
            }

            Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
            // Percorre todos os campos de "data" e apaga os que são "undefined",
            // para não apagar dados existentes sem querer.

            const user = await userModel.findByIdAndUpdate(req.params.id, data, {
                new: true,           // devolve o utilizador já atualizado
                runValidators: true, // aplica as regras do esquema
            });

            if (!user) {
                return res.status(404).json({ msg: "utilizador não encontrado!" });
            }

            res.status(200).json({ user: sanitize(user), msg: "utilizador atualizado com sucesso!" });
        } catch (error) {
            handleError(res, error);
        }
    },
};

module.exports = userController;
// Exporta o controller.