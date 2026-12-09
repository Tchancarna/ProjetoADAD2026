const bcrypt = require("bcryptjs");
const { User: userModel } = require("../models/users");
const { discos: discosModel } = require("../models/discos");
const { AppError, parseObjectId, handleError } = require("../utils/errors");
const { getPagination, buildMeta } = require("../utils/pagination");
const { pick, assignIds } = require("../utils/helpers");

// Campos que o cliente pode enviar ao CRIAR um utilizador
// (inclui "avaliacoes" para permitir carregar o users.json por POST)
const CREATE_FIELDS = ["id", "nome", "email", "idade", "cidade", "distrito", "pais", "data_registo", "ativo", "avaliacoes", "password"];
// Campos que se podem ALTERAR (as avaliações fazem-se pelo endpoint de review)
const UPDATE_FIELDS = ["nome", "email", "idade", "cidade", "distrito", "pais", "ativo", "password"];

// Remove a password antes de enviar um utilizador ao cliente
const sanitize = (user) => {
    const obj = user.toObject ? user.toObject() : { ...user };
    delete obj.password;
    return obj;
};

const userController = {

    // ---------- POST /users  (1 utilizador ou uma lista) ----------
    create: async (req, res) => {
        try {
            const prepare = async (body) => {
                const data = pick(body, CREATE_FIELDS);
                if (data.password) data.password = await bcrypt.hash(String(data.password), 10);
                return data;
            };

            if (Array.isArray(req.body)) {
                if (req.body.length === 0) throw new AppError(400, "A lista de utilizadores está vazia.");

                const items = await Promise.all(req.body.map(prepare));
                await assignIds(items, userModel);
                const users = await userModel.insertMany(items);

                return res.status(201).json({
                    total: users.length,
                    users: users.map(sanitize),
                    msg: "utilizadores criados com sucesso!",
                });
            }

            const [data] = await assignIds([await prepare(req.body)], userModel);
            const user = await userModel.create(data);
            res.status(201).json({ user: sanitize(user), msg: "utilizador criado com sucesso!" });

        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /users?page=1&limit=20 ----------
    getAll: async (req, res) => {
        try {
            const pg = getPagination(req.query);
            const [data, total] = await Promise.all([
                userModel.find().sort({ id: 1 }).skip(pg.skip).limit(pg.limit),
                userModel.countDocuments(),
            ]);
            res.json({ ...buildMeta(pg.page, pg.limit, total), data });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /users/:id  (utilizador + top 3 discos mais bem avaliados) ----------
    get: async (req, res) => {
        try {
            const _id = parseObjectId(req.params.id);
            const user = await userModel.findById(_id).lean();

            if (!user) throw new AppError(404, "utilizador não encontrado!");

            const top3Avaliados = await userModel.aggregate([
                { $match: { _id } },
                { $unwind: "$avaliacoes" },
                { $sort: { "avaliacoes.nota": -1, "avaliacoes.data": -1 } },
                { $limit: 3 },
                { $lookup: { from: "discos", localField: "avaliacoes.item_id", foreignField: "id", as: "disco" } },
                { $unwind: { path: "$disco", preserveNullAndEmptyArrays: true } },
                {
                    $project: {
                        _id: 0,
                        nota: "$avaliacoes.nota",
                        comentario: "$avaliacoes.comentario",
                        data: "$avaliacoes.data",
                        disco: "$disco",
                    },
                },
            ]);

            res.json({ ...user, top3Avaliados });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- PUT /users/:id ----------
    update: async (req, res) => {
        try {
            const _id = parseObjectId(req.params.id);
            const data = pick(req.body, UPDATE_FIELDS);

            if (data.password) data.password = await bcrypt.hash(String(data.password), 10);

            const user = await userModel.findByIdAndUpdate(_id, data, { new: true, runValidators: true });

            if (!user) throw new AppError(404, "utilizador não encontrado!");

            res.status(200).json({ user: sanitize(user), msg: "utilizador atualizado com sucesso!" });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- DELETE /users/:id ----------
    delete: async (req, res) => {
        try {
            const _id = parseObjectId(req.params.id);
            const user = await userModel.findByIdAndDelete(_id);

            if (!user) throw new AppError(404, "utilizador não encontrado!");

            res.status(200).json({ user: sanitize(user), msg: "utilizador excluido com sucesso!" });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- POST /users/:id/review/:dataset_id ----------
    // :id = _id do utilizador;  :dataset_id = _id do disco (também aceita o "id" numérico)
    // Corpo: { "nota": 1-5, "comentario": "texto", "data": "2026-12-06" (opcional) }
    addReview: async (req, res) => {
        try {
            const userId = parseObjectId(req.params.id);

            const nota = Number(req.body.nota);
            if (req.body.nota === undefined || !Number.isInteger(nota) || nota < 1 || nota > 5) {
                throw new AppError(400, "A nota tem de ser um número inteiro entre 1 e 5.");
            }

            let data = new Date();
            if (req.body.data !== undefined) {
                data = new Date(req.body.data);
                if (Number.isNaN(data.getTime())) throw new AppError(400, "Data inválida (use o formato AAAA-MM-DD).");
            }

            const ref = String(req.params.dataset_id);
            let disco;
            if (/^[0-9a-fA-F]{24}$/.test(ref)) disco = await discosModel.findById(ref).lean();
            else if (/^\d+$/.test(ref)) disco = await discosModel.findOne({ id: Number(ref) }).lean();
            else throw new AppError(400, "ID do disco inválido.");

            if (!disco) throw new AppError(404, "disco não encontrado!");

            const review = {
                item_id: disco.id,
                nota,
                comentario: req.body.comentario ? String(req.body.comentario) : "",
                data,
            };

            const user = await userModel.findByIdAndUpdate(
                userId,
                { $push: { avaliacoes: review } },
                { new: true, runValidators: true }
            ).lean();

            if (!user) throw new AppError(404, "utilizador não encontrado!");

            res.status(201).json({
                review,
                user: { _id: user._id, nome: user.nome, totalAvaliacoes: user.avaliacoes.length },
                disco: { _id: disco._id, id: disco.id, titulo: disco.titulo },
                msg: "review adicionada com sucesso!",
            });
        } catch (error) {
            handleError(res, error);
        }
    },
};

module.exports = userController;