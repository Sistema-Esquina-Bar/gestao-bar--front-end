import { Link, useSearchParams } from 'react-router-dom';
import useBodyClass from '../hooks/useBodyClass.js';
import Marca from '../components/Marca.jsx';

export default function Aguardando() {
  useBodyClass('aguardando');
  const [params] = useSearchParams();
  const nome = params.get('nome') || 'funcionário';

  return (
    <>
      <Marca />
      <div className="card centro">
        <span className="grande" style={{ color: 'var(--dourado)' }}>🕒</span>
        <h2>Aguardando liberação</h2>
        <p>
          Olá, <span>{nome}</span>! Seu cadastro está aguardando a liberação.
          O gerente deve definir sua função antes do acesso ao sistema.
        </p>
        <Link className="btn btn-claro" to="/login">⎋ Sair</Link>
      </div>
    </>
  );
}
