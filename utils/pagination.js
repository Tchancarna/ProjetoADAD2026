const { AppError } = require("./errors");

// Lê ?page=1&limit=20 do endereço e valida.
// Por omissão: página 1 e 20 documentos por página (máximo 100).
function getPagination(query, defaultLimit = 20, maxLimit = 100) {
    const page = query.page === undefined ? 1 : Number(query.page);
    const limit = query.limit === undefined ? defaultLimit : Number(query.limit);

    if (!Number.isInteger(page) || page < 1) {
        throw new AppError(400, "O parâmetro 'page' tem de ser um inteiro maior ou igual a 1.");
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
        throw new AppError(400, `O parâmetro 'limit' tem de ser um inteiro entre 1 e ${maxLimit}.`);
    }
    return { page, limit, skip: (page - 1) * limit };
}

// Informação de paginação que vai na resposta
function buildMeta(page, limit, total) {
    return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

// Executa uma agregação e devolve só a página pedida + o total.
// $facet corre duas "sub-pipelines" ao mesmo tempo: uma para os dados
// da página e outra para contar o total.
async function aggregatePage(model, pipeline, pg) {
    const [result] = await model.aggregate([
        ...pipeline,
        {
            $facet: {
                data: [{ $skip: pg.skip }, { $limit: pg.limit }],
                total: [{ $count: "n" }],
            },
        },
    ]);
    const total = result.total[0] ? result.total[0].n : 0;
    return { ...buildMeta(pg.page, pg.limit, total), data: result.data };
}

module.exports = { getPagination, buildMeta, aggregatePage };
