import { useMemo, useState } from 'react';
import { useDados } from '../context/DadosContext.jsx';
import { moeda } from '../utils.js';

const SETORES = [
  { valor: 'balcao', nome: 'Balcão (não passa pela cozinha)' },
  { valor: 'espetinho', nome: 'Cozinha · Espetinhos (churrasqueira)' },
  { valor: 'cozinha', nome: 'Cozinha · Outros itens (porções, lanches...)' },
];

function Modal({ titulo, fechar, children }) {
  return (
    <div className="fundo-modal" onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <section className="modal" role="dialog" aria-modal="true">
        <button className="fechar" type="button" onClick={fechar} aria-label="Fechar">✕</button>
        <h2>{titulo}</h2>
        {children}
      </section>
    </div>
  );
}

export default function Estoque() {
  const { dados, adicionarCategoria, editarSetorCategoria, salvarProduto, removerProduto, adicionarEstoque } = useDados();
  const categorias = dados.categorias || [];
  const [filtro, setFiltro] = useState(-1);
  const [produto, setProduto] = useState(null);
  const [entrada, setEntrada] = useState(null);
  const [quantidade, setQuantidade] = useState('');
  const [categoriaNova, setCategoriaNova] = useState(false);
  const [nomeCategoria, setNomeCategoria] = useState('');
  const [setorCategoria, setSetorCategoria] = useState('balcao');
  const [setoresAberto, setSetoresAberto] = useState(false);

  const lista = useMemo(() => dados.produtos
    .filter((item) => filtro < 0 || item.cat === filtro)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), [dados.produtos, filtro]);

  async function salvar(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const salvo = await salvarProduto({
      ...(produto || {}),
      nome: String(form.get('nome')).trim(),
      cat: Number(form.get('categoria')),
      preco: Number(form.get('preco')),
      custo: Number(form.get('custo')),
      estoque: Number(form.get('estoque')),
      minEstoque: Number(form.get('minimo')),
    });
    if (salvo) setProduto(null);
  }

  async function confirmarEntrada(e) {
    e.preventDefault();
    const qtd = Number(quantidade);
    if (qtd > 0 && !(await adicionarEstoque(entrada.id, qtd))) return;
    setEntrada(null);
    setQuantidade('');
  }

  async function criarCategoria(e) {
    e.preventDefault();
    const nome = nomeCategoria.trim();
    if (nome && !categorias.includes(nome) && !(await adicionarCategoria(nome, setorCategoria))) return;
    setCategoriaNova(false);
    setNomeCategoria('');
    setSetorCategoria('balcao');
  }

  return (
    <main className="pagina">
      <div className="cabeca">
        <div><h1>Estoque</h1><p>{dados.produtos.length} produtos · {categorias.length} categorias</p></div>
        <div className="acoes-estoque">
          <button className="btn btn-secundario" onClick={() => setSetoresAberto(true)}>🔥 Setores</button>
          <button className="btn btn-secundario" onClick={() => setCategoriaNova(true)}>＋ Nova categoria</button>
          <button className="btn btn-novo" onClick={() => setProduto({ nome: '', cat: 0, preco: '', custo: '', estoque: 0, minEstoque: 5 })}>＋ Novo produto</button>
        </div>
      </div>
      <div className="cats cats-estoque">
        <button className={filtro === -1 ? 'on' : ''} onClick={() => setFiltro(-1)}>Todos</button>
        {categorias.map((nome, indice) => (
          <button key={nome} className={filtro === indice ? 'on' : ''} onClick={() => setFiltro(indice)}>{nome}</button>
        ))}
      </div>
      {!categorias.length && <p className="vazio">Comece criando uma categoria em “Nova categoria”.</p>}
      <div className="tabela-wrap">
        <table className="tabela-estoque">
          <thead><tr><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Ações</th></tr></thead>
          <tbody>
            {lista.map((item) => (
              <tr key={item.id}>
                <td><b>{item.nome}</b></td>
                <td>{categorias[item.cat] || 'Sem categoria'}</td>
                <td>{moeda(item.preco)}</td>
                <td><span className={`estoque-selo ${item.estoque <= item.minEstoque ? 'baixo' : ''}`}>{item.estoque} un.</span></td>
                <td className="botoes-tabela">
                  <button className="btn btn-entrada" onClick={() => setEntrada(item)}>＋ Entrada</button>
                  <button className="btn btn-secundario" onClick={() => setProduto(item)}>✎ Editar</button>
                  <button className="btn btn-cancelar" onClick={() => {
                    if (window.confirm(`Excluir ${item.nome}?`)) removerProduto(item.id);
                  }}>Excluir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {produto && (
        <Modal titulo={produto.id ? 'Editar produto' : 'Novo produto'} fechar={() => setProduto(null)}>
          <form onSubmit={salvar}>
            <label htmlFor="produto-nome">Nome do produto</label>
            <input id="produto-nome" name="nome" required defaultValue={produto.nome} />
            <label htmlFor="produto-cat">Categoria</label>
            <select id="produto-cat" name="categoria" defaultValue={produto.cat}>
              {categorias.map((nome, i) => <option key={nome} value={i}>{nome}</option>)}
            </select>
            <div className="form-grid">
              <div><label htmlFor="produto-preco">Preço de venda</label><input id="produto-preco" name="preco" type="number" step="0.01" min="0.01" required defaultValue={produto.preco} /></div>
              <div><label htmlFor="produto-custo">Custo</label><input id="produto-custo" name="custo" type="number" step="0.01" min="0" required defaultValue={produto.custo} /></div>
              <div><label htmlFor="produto-qtd">Estoque atual</label><input id="produto-qtd" name="estoque" type="number" min="0" required defaultValue={produto.estoque} /></div>
              <div><label htmlFor="produto-min">Avisar abaixo de</label><input id="produto-min" name="minimo" type="number" min="0" required defaultValue={produto.minEstoque} /></div>
            </div>
            <button className="btn btn-vinho" type="submit">Salvar produto</button>
          </form>
        </Modal>
      )}
      {entrada && (
        <Modal titulo={`Entrada · ${entrada.nome}`} fechar={() => setEntrada(null)}>
          <form onSubmit={confirmarEntrada}>
            <p className="sub">Estoque atual: {entrada.estoque} unidades.</p>
            <label htmlFor="entrada-qtd">Quantidade a adicionar</label>
            <input id="entrada-qtd" type="number" min="1" required autoFocus value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
            <button className="btn btn-vinho" type="submit">Registrar entrada</button>
          </form>
        </Modal>
      )}
      {setoresAberto && (
        <Modal titulo="Setor de cada categoria" fechar={() => setSetoresAberto(false)}>
          <p className="sub">Define para onde o pedido vai quando o garçom envia. A mudança vale para os próximos pedidos.</p>
          {dados.categoriasInfo.map((categoria) => (
            <div key={categoria.id}>
              <label htmlFor={`setor-${categoria.id}`}>{categoria.categoria}</label>
              <select id={`setor-${categoria.id}`} value={categoria.setor}
                      onChange={(e) => editarSetorCategoria(categoria.id, e.target.value)}>
                {SETORES.map((setor) => <option key={setor.valor} value={setor.valor}>{setor.nome}</option>)}
              </select>
            </div>
          ))}
        </Modal>
      )}
      {categoriaNova && (
        <Modal titulo="Nova categoria" fechar={() => setCategoriaNova(false)}>
          <form onSubmit={criarCategoria}>
            <label htmlFor="categoria-nome">Nome da categoria</label>
            <input id="categoria-nome" required minLength={2} value={nomeCategoria} onChange={(e) => setNomeCategoria(e.target.value)} />
            <label htmlFor="categoria-setor">Para onde vão os pedidos desta categoria?</label>
            <select id="categoria-setor" value={setorCategoria} onChange={(e) => setSetorCategoria(e.target.value)}>
              {SETORES.map((setor) => <option key={setor.valor} value={setor.valor}>{setor.nome}</option>)}
            </select>
            <button className="btn btn-vinho" type="submit">Criar categoria</button>
          </form>
        </Modal>
      )}
    </main>
  );
}