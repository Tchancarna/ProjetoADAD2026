// Testes automáticos da API. Mostra uma linha por teste: [OK] ou [FALHOU].
// Antes de correr:  1) npm run import   2) npm run dev  (noutro terminal)
// Uso:  npm run test:api
const BASE = process.env.API_URL || "http://localhost:3000/api";

let passed = 0;
let failed = 0;
const created = { discos: [], users: [] };   // para limpar no fim

async function call(method, path, body) {
    const res = await fetch(BASE + path, {
        method,
        headers: body !== undefined ? { "Content-Type": "application/json" } : {},
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data };
}

// check devolve uma mensagem de erro (texto) se algo estiver errado, ou nada se estiver certo
async function test(name, method, path, body, expected, check) {
    let ok = false;
    let detail = "";
    let r;
    try {
        r = await call(method, path, body);
        ok = r.status === expected;
        if (!ok) detail = `esperado ${expected}, recebido ${r.status} ${JSON.stringify(r.data).slice(0, 160)}`;
        else if (check) {
            const msg = check(r.data);
            if (msg) { ok = false; detail = msg; }
        }
    } catch (e) {
        detail = "sem resposta do servidor (a API está a correr? " + e.message + ")";
    }
    if (ok) passed++; else failed++;
    const tag = ok ? "[OK]    " : "[FALHOU]";
    console.log(`${tag} ${String(expected).padEnd(3)} ${method.padEnd(6)} ${path.slice(0, 48).padEnd(48)} ${name}`);
    if (!ok) console.log(`         -> ${detail}`);
    return r || { status: 0, data: null };
}

const eq = (actual, expected, label) =>
    actual === expected ? null : `${label}: esperado ${JSON.stringify(expected)}, obtido ${JSON.stringify(actual)}`;
const first = (...msgs) => msgs.find(Boolean);
const section = (t) => console.log(`\n=== ${t} ===`);

(async () => {
    console.log(`A testar ${BASE}\n`);

    try { await call("GET", "/discos?limit=1"); }
    catch { console.log("Não foi possível ligar à API. Corre 'npm run dev' noutro terminal."); process.exit(1); }

    // ---------------------------------------------------------------
    section("1. Listagens com paginação (dados do import)");
    const lista1 = await test("lista discos (página 1)", "GET", "/discos", undefined, 200,
        (d) => first(eq(d.total, 30, "total"), eq(d.data.length, 20, "tamanho da página"), eq(d.totalPages, 2, "totalPages")));
    await test("lista discos (página 2)", "GET", "/discos?page=2", undefined, 200,
        (d) => first(eq(d.data.length, 10, "tamanho da página")));
    const users = await test("lista utilizadores", "GET", "/users", undefined, 200,
        (d) => first(eq(d.total, 50, "total"), eq(d.data.length, 20, "tamanho da página"), eq(d.totalPages, 3, "totalPages")));

    // ---------------------------------------------------------------
    section("2. Rankings e consultas (valores calculados à parte a partir dos JSON)");
    const all = await call("GET", "/discos?limit=100");
    const disco1 = all.data.data.find((d) => d.id === 1);
    const user1 = (await call("GET", "/users?limit=100")).data.data.find((u) => u.id === 1);

    await test("disco com average score", "GET", `/discos/${disco1._id}`, undefined, 200,
        (d) => first(eq(d.averageScore, 3.9, "averageScore"), eq(d.totalReviews, 10, "totalReviews")));
    await test("top 3 por média", "GET", "/discos/top/3", undefined, 200,
        (d) => first(eq(d.data.map((x) => x.id).join(","), "10,16,30", "ids"), eq(d.data[0].averageScore, 4.56, "média do 1.º")));
    await test("ordenado por nº de avaliações (desc)", "GET", "/discos/ratings/desc", undefined, 200,
        (d) => first(eq(d.data[0].id, 20, "1.º disco"), eq(d.data[0].totalReviews, 16, "totalReviews do 1.º")));
    await test("ordenado por nº de avaliações (asc)", "GET", "/discos/ratings/asc", undefined, 200,
        (d) => first(eq(d.total, 30, "total"), d.data[0].totalReviews <= d.data[1].totalReviews ? null : "ordem errada"));
    await test("mais 5 estrelas", "GET", "/discos/star", undefined, 200,
        (d) => first(eq(d.data[0].id, 10, "1.º disco"), eq(d.data[0].fiveStarReviews, 6, "5 estrelas do 1.º")));
    await test("avaliados em 2026", "GET", "/discos/2026", undefined, 200,
        (d) => first(eq(d.total, 30, "total"), eq(d.data.length, 20, "tamanho da página"), eq(d.data[0].id, 13, "1.º disco")));
    await test("avaliados em 2024", "GET", "/discos/2024", undefined, 200,
        (d) => first(eq(d.total, 23, "total")));
    await test("utilizador + top 3 avaliados", "GET", `/users/${user1._id}`, undefined, 200,
        (d) => first(eq(d.top3Avaliados.length, 3, "top3"), eq(d.top3Avaliados[0].nota, 5, "nota"), eq(d.top3Avaliados[0].disco.id, 1, "disco do 1.º"),
            eq(d.password, undefined, "password não deve aparecer")));

    // ---------------------------------------------------------------
    section("3. Endpoints específicos do dataset");
    await test("pesquisa por género=Rock", "GET", "/discos/search?genero=Rock", undefined, 200, (d) => eq(d.total, 5, "total"));
    await test("pesquisa por artista=daft", "GET", "/discos/search?artista=daft", undefined, 200, (d) => eq(d.total, 2, "total"));
    await test("pesquisa por preço 10-15", "GET", "/discos/search?preco_min=10&preco_max=15", undefined, 200,
        (d) => d.data.every((x) => x.preco_eur >= 10 && x.preco_eur <= 15) ? null : "há discos fora do intervalo");
    await test("estatísticas por género", "GET", "/discos/stats/generos", undefined, 200,
        (d) => first(eq(d.total, 21, "total de géneros"), eq(d.data[0].totalDiscos, 5, "discos do 1.º género")));
    await test("discos dos anos 80", "GET", "/discos/decada/1980", undefined, 200, (d) => eq(d.total, 5, "total"));
    await test("recomendados para o utilizador 1", "GET", `/discos/recomendados/${user1._id}`, undefined, 200,
        (d) => first(Array.isArray(d.data) ? null : "data não é lista", d.data.length <= 10 ? null : "mais de 10"));

    // ---------------------------------------------------------------
    section("4. Criar, ler, atualizar e remover (CRUD)");
    const stamp = Date.now();
    const novoDisco = { titulo: "Disco de Teste", artista: "Artista Teste", formato: "CD", genero: "Teste",
        ano_lancamento: 2024, numero_faixas: 10, estado: "Novo", preco_eur: 9.99 };

    const c = await test("criar disco", "POST", "/discos", novoDisco, 201,
        (d) => first(d.response && d.response._id ? null : "sem _id", eq(d.response && d.response.id, 31, "id automático")));
    const discoId = c.data.response && c.data.response._id;
    created.discos.push(discoId);

    await test("ler o disco criado", "GET", `/discos/${discoId}`, undefined, 200, (d) => eq(d.totalReviews, 0, "totalReviews"));
    await test("atualizar disco", "PUT", `/discos/${discoId}`, { ...novoDisco, preco_eur: 12.5 }, 200,
        (d) => eq(d.updatediscos.preco_eur, 12.5, "preço"));
    await test("criar vários discos de uma vez", "POST", "/discos",
        [{ ...novoDisco, titulo: "Teste A" }, { ...novoDisco, titulo: "Teste B" }], 201, (d) => eq(d.total, 2, "total"))
        .then((r) => r.data.response && r.data.response.forEach((x) => created.discos.push(x._id)));

    const u = await test("criar utilizador", "POST", "/users",
        { nome: "Utilizador Teste", email: `teste${stamp}@exemplo.pt`, idade: 30, cidade: "Lisboa", password: "segredo123" }, 201,
        (d) => first(d.user && d.user._id ? null : "sem _id", eq(d.user.password, undefined, "password não deve aparecer")));
    const userId = u.data.user && u.data.user._id;
    created.users.push(userId);

    await test("criar vários utilizadores", "POST", "/users",
        [{ nome: "Teste A", email: `a${stamp}@exemplo.pt` }, { nome: "Teste B", email: `b${stamp}@exemplo.pt` }], 201, (d) => eq(d.total, 2, "total"))
        .then((r) => r.data.users && r.data.users.forEach((x) => created.users.push(x._id)));

    await test("atualizar utilizador", "PUT", `/users/${userId}`, { cidade: "Porto" }, 200, (d) => eq(d.user.cidade, "Porto", "cidade"));

    await test("adicionar review", "POST", `/users/${userId}/review/${discoId}`, { nota: 4, comentario: "Bom disco de teste." }, 201,
        (d) => first(eq(d.review.nota, 4, "nota"), eq(d.user.totalAvaliacoes, 1, "totalAvaliacoes")));
    await test("disco passa a ter average score", "GET", `/discos/${discoId}`, undefined, 200,
        (d) => first(eq(d.averageScore, 4, "averageScore"), eq(d.totalReviews, 1, "totalReviews")));

    // ---------------------------------------------------------------
    section("5. Erros (códigos HTTP)");
    await test("disco inexistente", "GET", "/discos/000000000000000000000000", undefined, 404);
    await test("utilizador inexistente", "GET", "/users/000000000000000000000000", undefined, 404);
    await test("id inválido", "GET", "/discos/abc", undefined, 400);
    await test("criar disco sem campos", "POST", "/discos", {}, 400);
    await test("criar disco com formato inválido", "POST", "/discos", { ...novoDisco, formato: "Cassete" }, 400);
    await test("email duplicado", "POST", "/users", { nome: "Repetido", email: `teste${stamp}@exemplo.pt` }, 409);
    await test("nota fora do intervalo", "POST", `/users/${userId}/review/${discoId}`, { nota: 9 }, 400);
    await test("review a disco inexistente", "POST", `/users/${userId}/review/000000000000000000000000`, { nota: 3 }, 404);
    await test("review de utilizador inexistente", "POST", `/users/000000000000000000000000/review/${discoId}`, { nota: 3 }, 404);
    await test("order inválido", "GET", "/discos/ratings/xyz", undefined, 400);
    await test("limit inválido no top", "GET", "/discos/top/0", undefined, 400);
    await test("paginação inválida", "GET", "/discos?limit=500", undefined, 400);
    await test("década inválida", "GET", "/discos/decada/1985", undefined, 400);
    await test("atualizar disco inexistente", "PUT", "/discos/000000000000000000000000", novoDisco, 404);
    await test("rota inexistente", "GET", "/xyz", undefined, 404);

    // ---------------------------------------------------------------
    section("6. Remoção (e limpeza dos dados de teste)");
    await test("remover disco", "DELETE", `/discos/${discoId}`, undefined, 200);
    await test("remover o mesmo disco outra vez", "DELETE", `/discos/${discoId}`, undefined, 404);
    await test("remover utilizador", "DELETE", `/users/${userId}`, undefined, 200);
    await test("remover o mesmo utilizador outra vez", "DELETE", `/users/${userId}`, undefined, 404);
    for (const id of created.discos.slice(1)) await call("DELETE", `/discos/${id}`);
    for (const id of created.users.slice(1)) await call("DELETE", `/users/${id}`);

    console.log(`\nResultado: ${passed} testes OK, ${failed} falharam (total ${passed + failed}).`);
    process.exit(failed ? 1 : 0);
})();
