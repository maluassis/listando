// Paleta, tamanho e tema. Carrega antes da tela para não piscar com as cores erradas.
const Aparencia = (() => {
  const PALETAS = [ // id, nome, cores da amostra, topo claro, topo escuro (os mesmos --top do style.css)
    ['mandala', 'Mandala', ['#d4f0f4', '#f2709c', '#f7c531'], '#d4f0f4', '#163a42'],
    ['boho', 'Pêssego boho', ['#ffdcc8', '#f07f65', '#8fa3b8'], '#ffdcc8', '#3a2822'],
    ['lavanda', 'Céu lavanda', ['#dbe4fa', '#5f78d6', '#f3b6c8'], '#dbe4fa', '#252c4d'],
    ['rosa', 'Rosa e girassol', ['#ffdbe5', '#ef6b93', '#f6c445'], '#ffdbe5', '#43242f'],
    ['azul', 'Azul e amarelo', ['#d7e6fa', '#3f74d1', '#f5c242'], '#d7e6fa', '#1f3352'],
    ['painel', 'Turquesa e rosa', ['#60c9c5', '#f5b5c0', '#c2456f'], '#60c9c5', '#1d5553']
  ];
  const OPCOES = { pal: PALETAS.map(p => p[0]), tam: ['p', 'm', 'g'], theme: ['auto', 'light', 'dark'] };
  const CHAVE = 'listando:aparencia', raiz = document.documentElement, escuro = matchMedia('(prefers-color-scheme: dark)');
  const at = { pal: 'mandala', tam: 'm', theme: 'auto' };
  // Embutido no claude.ai, quem decide o tema é a página de fora, até a pessoa escolher.
  function aplicar() {
    raiz.dataset.pal = at.pal; raiz.dataset.tam = at.tam;
    if (at.theme !== 'auto') raiz.dataset.theme = at.theme;
    const p = PALETAS.find(x => x[0] === at.pal), noite = at.theme === 'auto' ? escuro.matches : at.theme === 'dark';
    document.querySelector('meta[name=theme-color]').content = p[noite ? 4 : 3];
  }
  function mudar(k, v) {
    if (!OPCOES[k]?.includes(v)) return;
    at[k] = v;
    if (k === 'theme' && v === 'auto') delete raiz.dataset.theme;
    aplicar();
    try { localStorage.setItem(CHAVE, JSON.stringify(at)); } catch {}
  }
  try { const g = JSON.parse(localStorage.getItem(CHAVE)) || {}; for (const k in OPCOES) if (OPCOES[k].includes(g[k])) at[k] = g[k]; } catch {}
  aplicar(); escuro.addEventListener('change', aplicar);
  return { PALETAS, at, mudar };
})();
