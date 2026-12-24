/* ==========================================================
   Aba "Ajustes": responsáveis, metas e listas
   ========================================================== */

// Metas configuráveis: [chave, rótulo]
const MT = [
  ['acomp', '4.1 Total de acompanhamentos'],
  ['pern', '4.4 Pernoites'],
  ['sla4', '4.3 Média SLA, Acompanhamento'],
  ['prs', '5.1 Total de PRs'],
  ['sla5', '5.3 Média SLA, Pronta Resposta'],
];

// Caixa com uma lista editável (renomear, remover, adicionar)
function bloco(t, tit, ar) {
  const id = 'aj-' + t + (ar || '');

  const linhasItens = ativos(t, ar)
    .map(
      (x) =>
        `<div class="row">` +
        `<input id="it-${x.id}" data-ren="${x.id}" maxlength="60" aria-label="Nome" value="${esc(x.nome)}">` +
        `<button data-tira="${x.id}">${arma === x.id ? 'Confirmar' : 'Remover'}</button>` +
        `</div>`
    )
    .join('');

  return (
    `<div class="box"><h3>${tit}</h3>${linhasItens}` +
    `<div class="add" style="padding-left:0">` +
    `<input id="${id}" data-add="${t}" data-ar="${ar || ''}" maxlength="60" autocomplete="off" placeholder="Novo nome" aria-label="Novo nome em ${tit}">` +
    `<button data-addb="${id}">Adicionar</button>` +
    `</div>` +
    `</div>`
  );
}

// ---------- Tela de ajustes ----------
function vAjustes() {
  // Campos de meta para um período (mês "AAAA-MM" ou ano "AAAA")
  const m = (per, ks) =>
    ks
      .map(([k, l]) => {
        const dk = 'metas|' + per;
        const v = { ...DB.metas[per], ...S.D[dk] }[k];
        return `<label>${l}<input id="m-${per}-${k}" data-dk="${dk}" data-k="${k}" data-num="d" inputmode="decimal" autocomplete="off" value="${esc(mostra(v))}"></label>`;
      })
      .join('');

  const responsaveis =
    `<section style="margin-top:0"><h2>Responsáveis por departamento</h2>` +
    `<p class="hint">Cadastre o titular e quem pode substituir. No formulário, basta tocar no nome.</p>` +
    AR.map((a) => bloco('resp', a.n, a.id)).join('') +
    `</section>`;

  const metas =
    `<section><h2>Metas de ${mes().slice(5)}/${ano()}</h2>` +
    `<p class="hint">Para outro mês, mude a data no topo.</p>` +
    `<div class="g2">${m(mes(), MT)}</div>` +
    `<h2 style="margin:22px 0 10px">Metas do ano ${ano()}</h2>` +
    `<div class="g2">${m(ano(), [MT[0], MT[3]])}` +
    `<label>Unidade da média SLA<input id="m-un" data-dk="config|geral" data-k="un" maxlength="10" value="${esc(S.D['config|geral']?.un ?? un())}"></label>` +
    `</div>` +
    `<div class="act"><button class="pri" id="smeta">Salvar metas</button></div>` +
    `</section>`;

  const listas =
    `<section><h2>Listas</h2>` +
    `<p class="hint">Remover tira o nome do formulário, sem apagar o histórico.</p>` +
    Object.entries(LI)
      .map(([t, l]) => bloco(t, l[0]))
      .join('') +
    `</section>`;

  return [responsaveis, metas, listas].join('\n');
}
