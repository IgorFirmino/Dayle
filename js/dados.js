/* ==========================================================
   Dados: banco local (localStorage) ou remoto, e inicialização
   ========================================================== */

let anoAss = '';   // ano cujos dias estão sendo acompanhados
let solta = null;  // cancela a assinatura anterior

// Acompanha os dias do ano atual (troca ao mudar de ano)
function assina() {
  if (!store || anoAss === ano()) return;
  anoAss = ano();
  solta?.();
  DB.dias = {};
  pronto.dias = false;
  solta = store.sub(
    'dias',
    (m) => {
      DB.dias = m;
      pronto.dias = true;
      chegou();
    },
    anoAss
  );
}

// Acompanha todas as coleções
function liga() {
  for (const c in DB) {
    if (c === 'dias') continue;
    store.sub(c, (m) => {
      DB[c] = m;
      pronto[c] = true;
      chegou();
    });
  }
  assina();
}

// Junta objetos em profundidade
const junta = (a, b) => {
  const o = { ...a };
  for (const k in b) {
    o[k] =
      b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? junta(o[k] || {}, b[k]) : b[k];
  }
  return o;
};

// ---------- Banco local (só neste aparelho) ----------
function local() {
  const T = ls.g('daily-dados') || {};
  const subs = [];
  const emite = (c) => subs.filter((s) => s.c === c).forEach((s) => s.f());

  return {
    sub(c, cb, an) {
      const s = {
        c,
        f: () =>
          cb(
            Object.fromEntries(
              Object.entries(T)
                .filter(([p, x]) => p.startsWith(c + '/') && (!an || x.ano === an))
                .map(([p, x]) => [p.slice(c.length + 1), x])
            )
          ),
      };
      subs.push(s);
      s.f();
      return () => subs.splice(subs.indexOf(s), 1);
    },

    async merge(p, o) {
      T[p] = junta(T[p] || {}, o);
      ls.s('daily-dados', T);
      emite(p.split('/')[0]);
    },

    async del(p) {
      delete T[p];
      ls.s('daily-dados', T);
      emite(p.split('/')[0]);
    },
  };
}

// ---------- Banco remoto (compartilhado) ----------
function remoto(db) {
  const t = setTimeout(() => {
    if (!carregou()) {
      $('main').innerHTML =
        '<p>Os dados ainda não chegaram. Confira a internet: a página continua tentando.</p>';
    } else {
      fixo = 'Sem confirmação do servidor: os dados podem estar desatualizados.';
      aviso(fixo);
    }
  }, 10000);

  const conf = {}; // coleções confirmadas pelo servidor

  return {
    sub(c, cb, an) {
      let q = db.collection(c);
      if (an) q = q.where('ano', '==', an);

      return q.onSnapshot(
        (s) => {
          if (!s.metadata.fromCache) {
            conf[c] = 1;
            if (Object.keys(DB).every((x) => conf[x])) {
              clearTimeout(t);
              if (fixo) {
                fixo = '';
                aviso('');
              }
            }
          } else if (!s.size) {
            return;
          }
          cb(Object.fromEntries(s.docs.map((d) => [d.id, d.data()])));
        },
        (e) => {
          clearTimeout(t);
          console.error(e);
          if (carregou()) {
            fixo = 'A conexão com os dados caiu. Recarregue a página para continuar.';
            aviso(fixo);
          } else {
            $('main').innerHTML =
              '<p>Não foi possível abrir os dados. Recarregue a página ou peça acesso a quem compartilhou.</p>';
          }
        }
      );
    },

    async merge(p, o) {
      const r = db.doc(p);
      const um = async () => {
        const s = await r.get();
        if (s.exists) await r.update(o);
        else await r.set(o);
      };
      try {
        await um();
      } catch (e) {
        // Tenta mais uma vez se o servidor estiver indisponível
        if (e?.code !== 'unavailable') throw e;
        await new Promise((z) => setTimeout(z, 600 + Math.random() * 600));
        await um();
      }
    },

    del: (p) => db.doc(p).delete(),
  };
}

// ---------- Inicialização ----------
async function boot(h) {
  if (h?.D) {
    S = { ...S, ...h };
    S.D = { ...ls.g('daily-rascunho'), ...h.D };
  }
  $('dia').value = S.d;
  draw();

  // Fora do Claude: usa o banco local
  if (!window.claude?.use) {
    store = local();
    fixo = 'Modo local: os dados ficam só neste aparelho e não aparecem para os outros departamentos.';
    aviso(fixo);
    liga();
    return;
  }

  window.claude.use('downloads').then((x) => {
    dl = x;
    if ($('csv')) $('csv').hidden = !x;
  });

  window.claude
    .use('user')
    .then(async (u) => {
      if ((await u?.can('data.write')) === false) {
        ro = true;
        totais();
      }
    })
    .catch(() => {});

  const db = await window.claude.use('db');
  if (!db) {
    $('main').innerHTML =
      '<p>Para ver e preencher o Daily, entre na sua conta Claude e recarregue a página.</p>';
    return;
  }

  store = remoto(db);
  liga();
}

window.claude?.hot?.snapshot?.(() => ({ v: S.v, a: S.a, d: S.d, D: S.D, ed: S.ed }));

if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
