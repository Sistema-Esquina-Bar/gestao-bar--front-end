import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Header from './Header.jsx';

export default function RotaPrivada({ children, funcoes = [] }) {
  const { usuario, carregando } = useAuth();
  if (carregando) return <p className="vazio">Carregando…</p>;
  if (!usuario) return <Navigate to="/login" replace />;
  const permitidas = usuario.funcoes || [];
  if (funcoes.length && !permitidas.some((funcao) => funcoes.includes(funcao))) {
    return <Navigate to={permitidas.includes('Cozinha') ? '/cozinha' : '/comandas'} replace />;
  }
  return (
    <>
      <Header />
      {children}
    </>
  );
}