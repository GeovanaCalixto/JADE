import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Perfil = {
  nome_bebe: string;
  foto_path: string | null;
  data_ultima_menstruacao: string | null;
  data_prevista_parto: string | null;
};

type Evento = {
  id: number;
  titulo: string;
  tipo: "consulta" | "exame" | "lembrete";
  data_evento: string;
};

type Referencia = {
  inicio: number;
  fim: number;
  animal: string;
  imagem: string;
  comprimento: string;
  peso: string;
  frequencia: string;
  texto: string;
};

type Acompanhamento = {
  semanas: number;
  dias: number;
  diaGestacao: number;
  diasRestantes: number;
  trimestre: number;
  previsaoParto: string;
  idadeBebeSemanas: number;
  idadeBebeDias: number;
  porcentagem: number;
};

type Props = {
  session: Session;
};

const referencias: Referencia[] = [
  {
    inicio: 1,
    fim: 8,
    animal: "Pintinho no ninho",
    imagem: "https://openmoji.org/data/color/svg/1F423.svg",
    comprimento: "até cerca de 1,6 cm",
    peso: "ainda muito pequeno",
    frequencia: "em formação",
    texto: "O início de uma história única e cheia de carinho.",
  },
  {
    inicio: 9,
    fim: 12,
    animal: "Coelhinho",
    imagem: "https://openmoji.org/data/color/svg/1F430.svg",
    comprimento: "cerca de 5 a 6 cm",
    peso: "aproximadamente 10 a 15 g",
    frequencia: "referência avaliada em consultas",
    texto: "Uma fase de muitas transformações e descobertas.",
  },
  {
    inicio: 13,
    fim: 16,
    animal: "Raposinha",
    imagem: "https://openmoji.org/data/color/svg/1F98A.svg",
    comprimento: "cerca de 12 a 16 cm",
    peso: "aproximadamente 80 a 120 g",
    frequencia: "110 a 160 bpm",
    texto: "A Jade segue crescendo a cada novo dia.",
  },
  {
    inicio: 17,
    fim: 20,
    animal: "Gatinho",
    imagem: "https://openmoji.org/data/color/svg/1F431.svg",
    comprimento: "cerca de 20 a 25 cm",
    peso: "aproximadamente 200 a 300 g",
    frequencia: "110 a 160 bpm",
    texto: "Os momentos especiais desta fase começam a se revelar.",
  },
  {
    inicio: 21,
    fim: 24,
    animal: "Pandinha",
    imagem: "https://openmoji.org/data/color/svg/1F43C.svg",
    comprimento: "cerca de 27 a 30 cm",
    peso: "aproximadamente 500 a 650 g",
    frequencia: "110 a 160 bpm",
    texto: "A conexão com a Jade fica cada vez mais presente.",
  },
  {
    inicio: 25,
    fim: 27,
    animal: "Koalinha",
    imagem: "https://openmoji.org/data/color/svg/1F428.svg",
    comprimento: "cerca de 34 a 36 cm da cabeça aos pés",
    peso: "aproximadamente 800 a 900 g",
    frequencia: "110 a 160 bpm",
    texto: "A Jade cresce com força e a espera ganha ainda mais carinho.",
  },
  {
    inicio: 28,
    fim: 28,
    animal: "Koalinha",
    imagem: "https://openmoji.org/data/color/svg/1F428.svg",
    comprimento: "aproximadamente 37,5 cm da cabeça aos pés",
    peso: "aproximadamente 1.000 g",
    frequencia: "110 a 160 bpm",
    texto: "A Jade entra no terceiro trimestre, em uma fase linda de crescimento.",
  },
  {
    inicio: 29,
    fim: 32,
    animal: "Elefantinho",
    imagem: "https://openmoji.org/data/color/svg/1F418.svg",
    comprimento: "cerca de 38 a 43 cm",
    peso: "aproximadamente 1,1 a 1,7 kg",
    frequencia: "110 a 160 bpm",
    texto: "É tempo de preparar cada detalhe com calma.",
  },
  {
    inicio: 33,
    fim: 36,
    animal: "Ursinho",
    imagem: "https://openmoji.org/data/color/svg/1F43B.svg",
    comprimento: "cerca de 43 a 47 cm",
    peso: "aproximadamente 1,9 a 2,6 kg",
    frequencia: "110 a 160 bpm",
    texto: "A chegada da Jade está ficando bem próxima.",
  },
  {
    inicio: 37,
    fim: 42,
    animal: "Cervo bebê",
    imagem: "https://openmoji.org/data/color/svg/1F98C.svg",
    comprimento: "cerca de 48 a 52 cm",
    peso: "aproximadamente 2,8 a 3,6 kg",
    frequencia: "110 a 160 bpm",
    texto: "Uma fase muito especial, de espera e acolhimento.",
  },
];

function criarDataLocal(valor: string) {
  const [ano, mes, dia] = valor.split("-").map(Number);
  return new Date(ano, mes - 1, dia, 12);
}

function dataTexto(data: Date) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function adicionarDias(data: Date, quantidade: number) {
  const novaData = new Date(data);
  novaData.setDate(novaData.getDate() + quantidade);
  return novaData;
}

function textoSemanasDias(semanas: number, dias: number) {
  const textoSemana = semanas === 1 ? "semana" : "semanas";
  const textoDia = dias === 1 ? "dia" : "dias";

  return `${semanas} ${textoSemana} e ${dias} ${textoDia}`;
}

function calcularAcompanhamento(
  dum: string | null,
  dpp: string | null
): Acompanhamento | null {
  let inicioGestacao: Date | null = null;
  let previsaoParto: Date | null = null;

  // A DPP definida pela equipe médica tem prioridade.
  if (dpp) {
    previsaoParto = criarDataLocal(dpp);
    inicioGestacao = adicionarDias(previsaoParto, -280);
  } else if (dum) {
    inicioGestacao = criarDataLocal(dum);
    previsaoParto = adicionarDias(inicioGestacao, 280);
  }

  if (!inicioGestacao || !previsaoParto) return null;

  const hoje = new Date();
  hoje.setHours(12, 0, 0, 0);

  const diasDesdeInicio = Math.round(
    (hoje.getTime() - inicioGestacao.getTime()) / (1000 * 60 * 60 * 24)
  );

  const diaGestacao = Math.min(Math.max(diasDesdeInicio, 0), 280);
  const semanas = Math.floor(diaGestacao / 7);
  const dias = diaGestacao % 7;
  const diasRestantes = Math.max(280 - diaGestacao, 0);

  // A idade fetal é aproximadamente duas semanas menor que a idade gestacional.
  const idadeBebeEmDias = Math.max(diaGestacao - 14, 0);

  return {
    semanas,
    dias,
    diaGestacao,
    diasRestantes,
    trimestre: semanas >= 28 ? 3 : semanas >= 14 ? 2 : 1,
    previsaoParto: dataTexto(previsaoParto),
    idadeBebeSemanas: Math.floor(idadeBebeEmDias / 7),
    idadeBebeDias: idadeBebeEmDias % 7,
    porcentagem: (diaGestacao / 280) * 100,
  };
}

function Gestacao({ session }: Props) {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [nome, setNome] = useState("Jade");
  const [dum, setDum] = useState("");
  const [dpp, setDpp] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [fotoUrl, setFotoUrl] = useState("");
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [mensagem, setMensagem] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [mes, setMes] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  useEffect(() => {
    void carregarPerfil();
    void carregarEventos();
  }, []);

  async function carregarPerfil() {
    const { data } = await supabase
      .from("gestacao_perfil")
      .select(
        "nome_bebe, foto_path, data_ultima_menstruacao, data_prevista_parto"
      )
      .eq("id", true)
      .maybeSingle();

    if (!data) return;

    const perfilAtual = data as Perfil;
    setPerfil(perfilAtual);
    setNome(perfilAtual.nome_bebe);
    setDum(perfilAtual.data_ultima_menstruacao ?? "");
    setDpp(perfilAtual.data_prevista_parto ?? "");

    if (perfilAtual.foto_path) {
      const { data: link } = await supabase.storage
        .from("gestacao-perfil")
        .createSignedUrl(perfilAtual.foto_path, 60 * 60);

      setFotoUrl(link?.signedUrl ?? "");
    }
  }

  async function carregarEventos() {
    const { data } = await supabase
      .from("consultas")
      .select("id, titulo, tipo, data_evento")
      .order("data_evento", { ascending: true });

    setEventos((data ?? []) as Evento[]);
  }

  const acompanhamento = useMemo(
    () => calcularAcompanhamento(dum || null, dpp || null),
    [dum, dpp]
  );

  const semanaReferencia = acompanhamento
    ? Math.min(Math.max(acompanhamento.semanas, 1), 42)
    : null;

  const referencia = useMemo(() => {
    if (!semanaReferencia) return null;

    return referencias.find(
      (item) =>
        semanaReferencia >= item.inicio && semanaReferencia <= item.fim
    );
  }, [semanaReferencia]);

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!dum && !dpp) {
      setMensagem(
        "Informe a data da última menstruação ou a data prevista do parto."
      );
      return;
    }

    setSalvando(true);
    setMensagem("");

    let fotoPath = perfil?.foto_path ?? null;

    if (foto) {
      const nomeSeguro = foto.name.replace(/[^\w.-]/g, "-");
      fotoPath = `${session.user.id}/${Date.now()}-${nomeSeguro}`;

      const { error: erroUpload } = await supabase.storage
        .from("gestacao-perfil")
        .upload(fotoPath, foto);

      if (erroUpload) {
        setSalvando(false);
        setMensagem("Não foi possível enviar a foto.");
        return;
      }
    }

    const { error } = await supabase.from("gestacao_perfil").upsert(
      {
        id: true,
        nome_bebe: nome.trim() || "Jade",
        foto_path: fotoPath,
        data_ultima_menstruacao: dum || null,
        data_prevista_parto: dpp || null,
        criado_por: session.user.id,
        atualizado_em: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    setSalvando(false);

    if (error) {
      setMensagem("Não foi possível salvar as informações.");
      return;
    }

    setFoto(null);
    setMensagem("Acompanhamento atualizado com carinho.");
    await carregarPerfil();
  }

  function formatarData(data: string) {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(criarDataLocal(data));
  }

  function mudarMes(direcao: number) {
    setMes(new Date(mes.getFullYear(), mes.getMonth() + direcao, 1));
  }

  const diasCalendario = useMemo(() => {
    const primeiroDia = new Date(mes.getFullYear(), mes.getMonth(), 1);
    const inicio = new Date(primeiroDia);
    inicio.setDate(primeiroDia.getDate() - primeiroDia.getDay());

    return Array.from({ length: 42 }, (_, indice) => {
      const data = new Date(inicio);
      data.setDate(inicio.getDate() + indice);
      return data;
    });
  }, [mes]);

  return (
    <div className="pagina-gestacao">
      <p className="sobretitulo">MINHA GESTAÇÃO</p>
      <h1>Nossa espera pela {perfil?.nome_bebe ?? "Jade"}</h1>

      <p className="texto-introducao">
        Um acompanhamento carinhoso da evolução da gestação e dos cuidados
        importantes.
      </p>

      {!perfil ? (
        <form className="formulario-diario" onSubmit={salvar}>
          <h2>Vamos começar?</h2>

          <label htmlFor="nome-bebe">Nome da bebê</label>
          <input
            id="nome-bebe"
            value={nome}
            onChange={(evento) => setNome(evento.target.value)}
            required
          />

          <label htmlFor="foto-bebe">Foto especial (opcional)</label>
          <input
            id="foto-bebe"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(evento) => setFoto(evento.target.files?.[0] ?? null)}
          />

          <label htmlFor="dum">Data da última menstruação</label>
          <input
            id="dum"
            type="date"
            value={dum}
            onChange={(evento) => setDum(evento.target.value)}
          />

          <label htmlFor="dpp">
            Data prevista do parto definida pela equipe médica
          </label>
          <input
            id="dpp"
            type="date"
            value={dpp}
            onChange={(evento) => setDpp(evento.target.value)}
          />

          <p className="texto-ajuda">
            Quando preenchida, a DPP será a referência principal do JADE.
          </p>

          <button className="botao-principal" disabled={salvando}>
            {salvando ? "Guardando..." : "Começar acompanhamento"}
          </button>

          {mensagem && <p className="mensagem-diario">{mensagem}</p>}
        </form>
      ) : (
        <>
          <section className="resumo-gestacao">
            <div className="foto-gestacao">
              {fotoUrl ? (
                <img src={fotoUrl} alt={`Foto de ${perfil.nome_bebe}`} />
              ) : (
                <span>J</span>
              )}
            </div>

            <div>
              <p>ACOMPANHAMENTO ATUAL</p>
              <h2>
                {acompanhamento
                  ? textoSemanasDias(
                    acompanhamento.semanas,
                    acompanhamento.dias
                  )
                  : "Defina uma data"}
              </h2>

              {acompanhamento && (
                <>
                  <span>{acompanhamento.trimestre}º trimestre</span>
                  <br />
                  <span>
                    Dia {acompanhamento.diaGestacao} da gestação
                  </span>
                </>
              )}
            </div>

            <img
              className="ilustracao-barriga"
              src="/onca-mae.png" 
              alt="Ilustração de uma onça-pintada grávida"
            />

          </section>

          {acompanhamento && (
            <section className="progresso-gestacao">
              <div>
                <p>CAMINHO ATÉ O ENCONTRO</p>
                <h2>
                  Faltam{" "}
                  {textoSemanasDias(
                    Math.floor(acompanhamento.diasRestantes / 7),
                    acompanhamento.diasRestantes % 7
                  )}                </h2>
                <span>
                  DPP: {formatarData(acompanhamento.previsaoParto)}
                </span>
              </div>

              <div
                className="barra-progresso-gestacao"
                aria-label={`${Math.round(acompanhamento.porcentagem)}% da gestação`}
              >
                <span
                  style={{ width: `${acompanhamento.porcentagem}%` }}
                />
              </div>

              <p>
                Idade aproximada da bebê:{" "}
                {textoSemanasDias(
                  acompanhamento.idadeBebeSemanas,
                  acompanhamento.idadeBebeDias
                )}
              </p>
            </section>
          )}

          {referencia && (
            <section className="referencia-semanal">
              <img
                src={referencia.imagem}
                alt={`Ilustração de ${referencia.animal}`}
              />

              <div>
                <p>VISUAL DA FASE: {referencia.animal}</p>
                <h2>{referencia.texto}</h2>

                <span>
                  Comprimento: {referencia.comprimento}
                  <br />
                  Peso: {referencia.peso}
                  <br />
                  Frequência cardíaca de referência: {referencia.frequencia}
                </span>
              </div>
            </section>
          )}

          <p className="aviso-medidas">
            Medidas aproximadas para referência. Peso, tamanho e frequência
            cardíaca devem ser acompanhados individualmente pela equipe médica
            e pelos exames da gestação.
          </p>

          <details className="editar-gestacao">
            <summary>Editar informações da gestação</summary>

            <form className="formulario-diario" onSubmit={salvar}>
              <label htmlFor="editar-nome">Nome da bebê</label>
              <input
                id="editar-nome"
                value={nome}
                onChange={(evento) => setNome(evento.target.value)}
              />

              <label htmlFor="editar-foto">Atualizar foto</label>
              <input
                id="editar-foto"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(evento) =>
                  setFoto(evento.target.files?.[0] ?? null)
                }
              />

              <label htmlFor="editar-dum">
                Data da última menstruação
              </label>
              <input
                id="editar-dum"
                type="date"
                value={dum}
                onChange={(evento) => setDum(evento.target.value)}
              />

              <label htmlFor="editar-dpp">
                Data prevista do parto definida pela equipe médica
              </label>
              <input
                id="editar-dpp"
                type="date"
                value={dpp}
                onChange={(evento) => setDpp(evento.target.value)}
              />

              <p className="texto-ajuda">
                A DPP preenchida é usada como referência principal na
                contagem.
              </p>

              <button className="botao-principal" disabled={salvando}>
                {salvando ? "Guardando..." : "Salvar alterações"}
              </button>

              {mensagem && <p className="mensagem-diario">{mensagem}</p>}
            </form>
          </details>
        </>
      )}

      <section className="calendario-gestacao">
        <div className="cabecalho-calendario">
          <div>
            <p className="sobretitulo">CALENDÁRIO</p>
            <h2>
              {new Intl.DateTimeFormat("pt-BR", {
                month: "long",
                year: "numeric",
              }).format(mes)}
            </h2>
          </div>

          <div className="navegacao-calendario">
            <button type="button" onClick={() => mudarMes(-1)}>
              ←
            </button>
            <button type="button" onClick={() => mudarMes(1)}>
              →
            </button>
          </div>
        </div>

        <div className="dias-semana">
          <span>Dom</span>
          <span>Seg</span>
          <span>Ter</span>
          <span>Qua</span>
          <span>Qui</span>
          <span>Sex</span>
          <span>Sáb</span>
        </div>

        <div className="grade-calendario">
          {diasCalendario.map((dia) => {
            const data = dataTexto(dia);
            const eventosDoDia = eventos.filter(
              (evento) => evento.data_evento === data
            );
            const foraDoMes = dia.getMonth() !== mes.getMonth();

            return (
              <div
                className={`dia-calendario ${foraDoMes ? "fora-do-mes" : ""}`}
                key={data}
              >
                <span>{dia.getDate()}</span>

                {eventosDoDia.slice(0, 2).map((evento) => (
                  <small className={`evento-${evento.tipo}`} key={evento.id}>
                    {evento.titulo}
                  </small>
                ))}
              </div>
            );
          })}
        </div>

        <p className="legenda-calendario">
          Consultas, exames e lembretes são criados na área Saúde e aparecem
          aqui automaticamente.
        </p>
      </section>
    </div>
  );
}

export default Gestacao;