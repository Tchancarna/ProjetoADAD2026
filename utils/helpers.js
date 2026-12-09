// Copia apenas os campos permitidos de um objeto (ignora o resto)
function pick(obj, fields) {
    const out = {};
    for (const f of fields) {
        if (obj[f] !== undefined) out[f] = obj[f];
    }
    return out;
}

// Próximo "id" numérico livre (maior id existente + 1)
async function nextId(model) {
    const last = await model.findOne().sort({ id: -1 }).select("id").lean();
    return last ? last.id + 1 : 1;
}

// Dá um "id" aos itens que não o trazem, continuando a numeração
async function assignIds(items, model) {
    let next = await nextId(model);
    for (const it of items) {
        if (typeof it.id === "number" && it.id >= next) next = it.id + 1;
    }
    for (const it of items) {
        if (it.id === undefined) it.id = next++;
    }
    return items;
}

// Escapa símbolos especiais para usar texto do utilizador numa expressão regular
function escapeRegex(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = { pick, nextId, assignIds, escapeRegex };
