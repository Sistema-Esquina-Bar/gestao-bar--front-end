import useBodyClass from '../hooks/useBodyClass.js';
import Marca from './Marca.jsx';

// layout de login, cadastro e confirmar e-mail
export default function PaginaDividida({ children, mainClass = 'lado-form' }) {
  useBodyClass('dividida');
  return (
    <>
      <div className="lado-foto">
        <Marca />
        <p>Acesso exclusivo para a equipe do bar.</p>
      </div>
      <main className={mainClass}>{children}</main>
    </>
  );
}
