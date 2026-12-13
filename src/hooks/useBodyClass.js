import { useEffect } from 'react';

// o CSS original usa classes no <body> (dividida, inicio, aguardando)
export default function useBodyClass(nome) {
  useEffect(() => {
    document.body.className = nome || '';
    return () => { document.body.className = ''; };
  }, [nome]);
}
