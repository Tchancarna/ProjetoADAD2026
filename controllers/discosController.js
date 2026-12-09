const { discos: discosModel } = require("../models/discos");
const { User: userModel } = require("../models/users");
const { AppError, parseObjectId, handleError } = require("../utils/errors");
const { getPagination, buildMeta, aggregatePage } = require("../utils/pagination");
const { pick, assignIds, escapeRegex } = require("../utils/helpers");

// Campos que o cliente pode enviar
const FIELDS = ["id", "titulo", "artista", "formato", "genero", "ano_lancamento", "numero_faixas", "estado", "preco_eur"];

// Passos de agregação reutilizados nos rankings:
// recebem documentos { _id: <id do disco>, ... } e juntam-lhes
// toda a informação do disco (+ campos extra, como a média).
function joinDisco(extra) {
    return [
        { $lookup: { from: "discos", localField: "_id", foreignField: "id", as: "disco" } },
        { $unwind: "$disco" },
        { $replaceRoot: { newRoot: { $mergeObjects: ["$disco", extra] } } },
    ];
}

const round2 = (n) => Math.round(n * 100) / 100;

const discosController = {

    // ---------- POST /discos  (1 disco ou uma lista de discos) ----------
    create: async (req, res) => {
        try {
            if (Array.isArray(req.body)) {
                if (req.body.length === 0) throw new AppError(400, "A lista de discos está vazia.");

                const items = req.body.map((d) => pick(d, FIELDS));
                await assignIds(items, discosModel);
                const response = await discosModel.insertMany(items);

                return res.status(201).json({ total: response.length, response, msg: "discos criados com sucesso!" });
            }

            const [disco] = await assignIds([pick(req.body, FIELDS)], discosModel);
            const response = await discosModel.create(disco);
            res.status(201).json({ response, msg: "disco criado com sucesso!" });

        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos?page=1&limit=20 ----------
    getAll: async (req, res) => {
        try {
            const pg = getPagination(req.query);
            const [data, total] = await Promise.all([
                discosModel.find().sort({ id: 1 }).skip(pg.skip).limit(pg.limit),
                discosModel.countDocuments(),
            ]);
            res.json({ ...buildMeta(pg.page, pg.limit, total), data });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/:id  (disco + average score) ----------
    // Esta rota também recebe /discos/2024 (ano). Ver getByIdOrYear.
    get: async (req, res) => {
        try {
            const _id = parseObjectId(req.params.id);
            const disco = await discosModel.findById(_id).lean();

            if (!disco) throw new AppError(404, "disco não encontrado!");

            // Média das notas de todos os utilizadores a este disco
            const [stats] = await userModel.aggregate([
                { $unwind: "$avaliacoes" },
                { $match: { "avaliacoes.item_id": disco.id } },
                { $group: { _id: null, media: { $avg: "$avaliacoes.nota" }, total: { $sum: 1 } } },
            ]);

            res.json({
                ...disco,
                averageScore: stats ? round2(stats.media) : null,
                totalReviews: stats ? stats.total : 0,
            });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/:id  OU  GET /discos/:ano ----------
    // Um ObjectId tem 24 caracteres; um ano tem 4 dígitos. Nunca se confundem.
    getByIdOrYear: (req, res) => {
        if (/^\d{4}$/.test(req.params.id)) return discosController.byYear(req, res);
        return discosController.get(req, res);
    },

    // ---------- PUT /discos/:id ----------
    update: async (req, res) => {
        try {
            const _id = parseObjectId(req.params.id);
            const { id, ...changes } = pick(req.body, FIELDS); // o "id" do dataset não se altera

            const updated = await discosModel.findByIdAndUpdate(_id, changes, {
                new: true,
                runValidators: true,
            });

            if (!updated) throw new AppError(404, "disco não encontrado!");

            res.status(200).json({ updatediscos: updated, msg: "disco atualizado com sucesso!" });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- DELETE /discos/:id ----------
    delete: async (req, res) => {
        try {
            const _id = parseObjectId(req.params.id);
            const deleted = await discosModel.findByIdAndDelete(_id);

            if (!deleted) throw new AppError(404, "disco não encontrado!");

            res.status(200).json({ deletediscos: deleted, msg: "disco excluido com sucesso!" });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/top/:limit ----------
    // Discos com maior média de nota, por ordem descendente.
    // :limit = quantos discos entram no ranking. Se for > 20, as respostas
    // são paginadas (20 por página) com ?page=2, ?page=3...
    top: async (req, res) => {
        try {
            const limit = Number(req.params.limit);
            if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
                throw new AppError(400, "O :limit tem de ser um inteiro entre 1 e 100.");
            }
            const pageSize = 20;
            const pg = getPagination({ page: req.query.page }, pageSize);

            const data = await userModel.aggregate([
                { $unwind: "$avaliacoes" },
                { $group: { _id: "$avaliacoes.item_id", media: { $avg: "$avaliacoes.nota" }, total: { $sum: 1 } } },
                { $sort: { media: -1, total: -1, _id: 1 } },   // desempate: mais avaliações, depois menor id
                { $limit: limit },
                { $skip: pg.skip },
                { $limit: pageSize },
                ...joinDisco({ averageScore: { $round: ["$media", 2] }, totalReviews: "$total" }),
            ]);

            res.json({ limit, page: pg.page, pageSize, data });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/ratings/:order  (asc | desc) ----------
    // Discos ordenados pelo número total de avaliações (inclui os que têm 0).
    ratings: async (req, res) => {
        try {
            const order = String(req.params.order).toLowerCase();
            if (order !== "asc" && order !== "desc") {
                throw new AppError(400, "O :order tem de ser 'asc' ou 'desc'.");
            }
            const pg = getPagination(req.query);

            const pipeline = [
                {
                    $lookup: {
                        from: "users",
                        let: { iid: "$id" },
                        pipeline: [
                            { $unwind: "$avaliacoes" },
                            { $match: { $expr: { $eq: ["$avaliacoes.item_id", "$$iid"] } } },
                            { $count: "n" },
                        ],
                        as: "r",
                    },
                },
                { $addFields: { totalReviews: { $ifNull: [{ $arrayElemAt: ["$r.n", 0] }, 0] } } },
                { $project: { r: 0 } },
                { $sort: { totalReviews: order === "asc" ? 1 : -1, id: 1 } },
            ];

            res.json(await aggregatePage(discosModel, pipeline, pg));
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/star ----------
    // Discos com mais avaliações de 5 estrelas (do que tem mais para o que tem menos).
    star: async (req, res) => {
        try {
            const pg = getPagination(req.query);

            const pipeline = [
                { $unwind: "$avaliacoes" },
                { $match: { "avaliacoes.nota": 5 } },
                { $group: { _id: "$avaliacoes.item_id", fiveStarReviews: { $sum: 1 } } },
                { $sort: { fiveStarReviews: -1, _id: 1 } },
                ...joinDisco({ fiveStarReviews: "$fiveStarReviews" }),
            ];

            res.json(await aggregatePage(userModel, pipeline, pg));
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/:ano ----------
    // Discos avaliados num determinado ano.
    byYear: async (req, res) => {
        try {
            const year = Number(req.params.id);
            const pg = getPagination(req.query);

            const start = new Date(Date.UTC(year, 0, 1));
            const end = new Date(Date.UTC(year + 1, 0, 1));

            const pipeline = [
                { $unwind: "$avaliacoes" },
                { $match: { "avaliacoes.data": { $gte: start, $lt: end } } },
                {
                    $group: {
                        _id: "$avaliacoes.item_id",
                        reviewsInYear: { $sum: 1 },
                        media: { $avg: "$avaliacoes.nota" },
                    },
                },
                { $sort: { reviewsInYear: -1, _id: 1 } },
                ...joinDisco({ reviewsInYear: "$reviewsInYear", averageScoreInYear: { $round: ["$media", 2] } }),
            ];

            res.json({ year, ...(await aggregatePage(userModel, pipeline, pg)) });
        } catch (error) {
            handleError(res, error);
        }
    },

    // =====================================================================
    //  4 ENDPOINTS ESPECÍFICOS DO DATASET DE DISCOS
    // =====================================================================

    // ---------- GET /discos/search ----------
    // Pesquisa com filtros combináveis:
    // ?titulo= &artista= &genero= &formato= &estado= &ano_min= &ano_max= &preco_min= &preco_max=
    search: async (req, res) => {
        try {
            const pg = getPagination(req.query);
            const q = req.query;
            const filter = {};

            // texto parcial, sem distinguir maiúsculas
            if (q.titulo)  filter.titulo  = { $regex: escapeRegex(q.titulo),  $options: "i" };
            if (q.artista) filter.artista = { $regex: escapeRegex(q.artista), $options: "i" };
            // texto exato, sem distinguir maiúsculas
            if (q.genero)  filter.genero  = { $regex: `^${escapeRegex(q.genero)}$`,  $options: "i" };
            if (q.formato) filter.formato = { $regex: `^${escapeRegex(q.formato)}$`, $options: "i" };
            if (q.estado)  filter.estado  = { $regex: `^${escapeRegex(q.estado)}$`,  $options: "i" };

            const range = (field, min, max) => {
                const cond = {};
                for (const [op, val] of [["$gte", min], ["$lte", max]]) {
                    if (val === undefined) continue;
                    if (val === "" || Number.isNaN(Number(val))) {
                        throw new AppError(400, `Valor numérico inválido no filtro de ${field}.`);
                    }
                    cond[op] = Number(val);
                }
                if (Object.keys(cond).length) filter[field] = cond;
            };
            range("ano_lancamento", q.ano_min, q.ano_max);
            range("preco_eur", q.preco_min, q.preco_max);

            const [data, total] = await Promise.all([
                discosModel.find(filter).sort({ titulo: 1 }).skip(pg.skip).limit(pg.limit),
                discosModel.countDocuments(filter),
            ]);
            res.json({ ...buildMeta(pg.page, pg.limit, total), data });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/stats/generos ----------
    // Estatísticas por género: nº de discos e preços (médio, mínimo, máximo).
    statsGeneros: async (req, res) => {
        try {
            const pg = getPagination(req.query);

            const pipeline = [
                {
                    $group: {
                        _id: "$genero",
                        totalDiscos: { $sum: 1 },
                        precoMedio: { $avg: "$preco_eur" },
                        precoMin: { $min: "$preco_eur" },
                        precoMax: { $max: "$preco_eur" },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        genero: "$_id",
                        totalDiscos: 1,
                        precoMedio: { $round: ["$precoMedio", 2] },
                        precoMin: 1,
                        precoMax: 1,
                    },
                },
                { $sort: { totalDiscos: -1, genero: 1 } },
            ];

            res.json(await aggregatePage(discosModel, pipeline, pg));
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/decada/:decada ----------
    // Discos lançados numa década (ex.: 1980 → de 1980 a 1989).
    decada: async (req, res) => {
        try {
            const dec = req.params.decada;
            if (!/^\d{4}$/.test(dec) || Number(dec) % 10 !== 0) {
                throw new AppError(400, "A :decada tem de ter 4 dígitos e terminar em 0 (ex.: 1980).");
            }
            const start = Number(dec);
            const pg = getPagination(req.query);
            const filter = { ano_lancamento: { $gte: start, $lte: start + 9 } };

            const [data, total] = await Promise.all([
                discosModel.find(filter).sort({ ano_lancamento: 1, titulo: 1 }).skip(pg.skip).limit(pg.limit),
                discosModel.countDocuments(filter),
            ]);
            res.json({ decada: start, ...buildMeta(pg.page, pg.limit, total), data });
        } catch (error) {
            handleError(res, error);
        }
    },

    // ---------- GET /discos/recomendados/:userId ----------
    // Recomenda (até 10) discos que o utilizador ainda não avaliou, dos géneros
    // dos discos que ele avaliou com nota 4 ou 5. :userId é o _id do utilizador.
    recomendados: async (req, res) => {
        try {
            const _id = parseObjectId(req.params.userId);
            const user = await userModel.findById(_id).lean();
            if (!user) throw new AppError(404, "utilizador não encontrado!");

            const avaliados = user.avaliacoes.map((a) => a.item_id);
            const gostou = user.avaliacoes.filter((a) => a.nota >= 4).map((a) => a.item_id);

            const discosGostados = await discosModel.find({ id: { $in: gostou } }).lean();
            const contagem = {};
            for (const d of discosGostados) contagem[d.genero] = (contagem[d.genero] || 0) + 1;
            const generos = Object.keys(contagem).sort((a, b) => contagem[b] - contagem[a]);

            const data = generos.length === 0 ? [] : await discosModel
                .find({ genero: { $in: generos }, id: { $nin: avaliados } })
                .sort({ ano_lancamento: -1, titulo: 1 })
                .limit(10);

            res.json({
                user: { _id: user._id, nome: user.nome },
                generosPreferidos: generos,
                total: data.length,
                data,
            });
        } catch (error) {
            handleError(res, error);
        }
    },
};

module.exports = discosController;