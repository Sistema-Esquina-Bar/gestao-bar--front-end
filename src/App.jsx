import { Navigate, Route, Routes } from 'react-router-dom';
import RotaPrivada from './components/RotaPrivada.jsx';
import Inicio from './pages/Inicio.jsx';
import Login from './pages/Login.jsx';
import Cadastro from './pages/Cadastro.jsx';
import ConfirmarEmail from './pages/ConfirmarEmail.jsx';
import Aguardando from './pages/Aguardando.jsx';
import Comandas from './pages/Comandas.jsx';
import Comanda from './pages/Comanda.jsx';
import Cozinha from './pages/Cozinha.jsx';
import Estoque from './pages/Estoque.jsx';
import Gerencia from './pages/Gerencia.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/confirmar-email" element={<ConfirmarEmail />} />
      <Route path="/aguardando" element={<Aguardando />} />
      <Route path="/comandas" element={<RotaPrivada funcoes={['Garçom', 'Gerente']}><Comandas /></RotaPrivada>} />
      <Route path="/comandas/:id" element={<RotaPrivada funcoes={['Garçom', 'Gerente']}><Comanda /></RotaPrivada>} />
      <Route path="/cozinha" element={<RotaPrivada funcoes={['Cozinha', 'Gerente']}><Cozinha /></RotaPrivada>} />
      <Route path="/estoque" element={<RotaPrivada funcoes={['Gerente']}><Estoque /></RotaPrivada>} />
      <Route path="/gerencia" element={<RotaPrivada funcoes={['Gerente']}><Gerencia /></RotaPrivada>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
