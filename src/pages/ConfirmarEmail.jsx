import { Link, useSearchParams } from 'react-router-dom';
import PaginaDividida from '../components/PaginaDividida.jsx';

export default function ConfirmarEmail() {
  const [params] = useSearchParams();
  const email = params.get('email');

  return (
    <PaginaDividida mainClass="lado-lado lado-form">
      <div className="caixa card centro">
        <span className="grande" style={{ color: 'var(--verde)' }}>✉️</span>
        <h2>Confirme seu e-mail</h2>
        <p>
          O cadastro de <b>{email || 'seu e-mail'}</b> foi salvo no sistema. O gerente precisa
          escolher sua função na aba Equipe antes do primeiro acesso.
        </p>
        <Link className="btn btn-claro" to="/login">Voltar para o login</Link>
      </div>
    </PaginaDividida>
  );
}
