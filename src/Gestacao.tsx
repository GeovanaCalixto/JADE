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

type Props = {
  session: Session;
};

const referencias = [
  {
    inicio: 1,
    fim: 8,
    animal: "Pintinho no ninho",
    imagem: "https://openmoji.org/data/color/svg/1F423.svg",
    comprimento: "até cerca de 1,6 cm",
    peso: "ainda muito pequeno",
    texto: "O início de uma história única e cheia de carinho.",
  },
  {
    inicio: 9,
    fim: 12,
    animal: "Coelhinho",
    imagem: "https://openmoji.org/data/color/svg/1F430.svg",
    comprimento: "cerca de 5 a 6 cm",
    peso: "aproximadamente 10 a 15 g",
    texto: "Uma fase de muitas transformações e descobertas.",
  },
  {
    inicio: 13,
    fim: 16,
    animal: "Raposinha",
    imagem: "https://openmoji.org/data/color/svg/1F98A.svg",
    comprimento: "cerca de 12 a 16 cm",
    peso: "aproximadamente 80 a 120 g",
    texto: "A Jade segue crescendo a cada novo dia.",
  },
  {
    inicio: 17,
    fim: 20,
    animal: "Gatinho",
    imagem: "https://openmoji.org/data/color/svg/1F431.svg",
    comprimento: "cerca de 20 a 25 cm",
    peso: "aproximadamente 200 a 300 g",
    texto: "Os momentos especiais desta fase começam a se revelar.",
  },
  {
    inicio: 21,
    fim: 24,
    animal: "Pandinha",
    imagem: "https://openmoji.org/data/color/svg/1F43C.svg",
    comprimento: "cerca de 27 a 30 cm",
    peso: "aproximadamente 500 a 650 g",
    texto: "A conexão com a Jade fica cada vez mais presente.",
  },
  {
    inicio: 25,
    fim: 28,
    animal: "Koalinha",
    imagem: "https://openmoji.org/data/color/svg/1F428.svg",
    comprimento: "cerca de 34 a 38 cm",
    peso: "aproximadamente 700 g a 1 kg",
    texto: "A espera ganha ainda mais movimento, planos e amor.",
  },
  {
    inicio: 29,
    fim: 32,
    animal: "Elefantinho",
    imagem: "https://openmoji.org/data/color/svg/1F418.svg",
    comprimento: "cerca de 38 a 43 cm",
    peso: "aproximadamente 1,1 a 1,7 kg",
    texto: "É tempo de preparar cada detalhe com calma.",
  },
  {
    inicio: 33,
    fim: 36,
    animal: "Ursinho",
    imagem: "https://openmoji.org/data/color/svg/1F43B.svg",
    comprimento: "cerca de 43 a 47 cm",
    peso: "aproximadamente 1,9 a 2,6 kg",
    texto: "A chegada da Jade está ficando bem próxima.",
  },
  {
    inicio: 37,
    fim: 42,
    animal: "Cervo bebê",
    imagem: "https://openmoji.org/data/color/svg/1F98C.svg",
    comprimento: "cerca de 48 a 52 cm",
    peso: "aproximadamente 2,8 a 3,6 kg",
    texto: "Uma fase muito especial, de espera e acolhimento.",
  },
];

function dataTexto(data: Date) {
  return data.toISOString().slice(0, 10);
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

  function semanaAtual() {
    let inicio: Date | null = null;

    if (dum) {
      inicio = new Date(`${dum}T12:00:00`);
    } else if (dpp) {
      inicio = new Date(`${dpp}T12:00:00`);
      inicio.setDate(inicio.getDate() - 280);
    }

    if (!inicio) return null;

    const hoje = new Date();
    const dias = Math.floor(
      (hoje.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)
    );

    return Math.min(Math.max(Math.floor(dias / 7) + 1, 1), 42);
  }

  const semana = semanaAtual();

  const referencia = useMemo(() => {
    if (!semana) return null;

    return referencias.find(
      (item) => semana >= item.inicio && semana <= item.fim
    );
  }, [semana]);

  const previsaoParto = useMemo(() => {
    if (dpp) return dpp;
    if (!dum) return null;

    const data = new Date(`${dum}T12:00:00`);
    data.setDate(data.getDate() + 280);
    return dataTexto(data);
  }, [dum, dpp]);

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
    }).format(new Date(`${data}T12:00:00`));
  }

  function mudarMes(direcao: number) {
    setMes(new Date(mes.getFullYear(), mes.getMonth() + direcao, 1));
  }

  const dias = useMemo(() => {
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

          <p className="texto-ajuda">ou</p>

          <label htmlFor="dpp">Data prevista do parto</label>
          <input
            id="dpp"
            type="date"
            value={dpp}
            onChange={(evento) => setDpp(evento.target.value)}
          />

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
              <p>SEMANA ATUAL</p>
              <h2>
                {semana
                  ? `${semana} semanas com a ${perfil.nome_bebe}`
                  : "Defina uma data"}
              </h2>
              <span>
                {previsaoParto
                  ? `Previsão: ${formatarData(previsaoParto)}`
                  : ""}
              </span>
            </div>
          </section>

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
                  Tamanho aproximado: {referencia.comprimento}
                  <br />
                  Peso aproximado: {referencia.peso}
                </span>
              </div>
            </section>
          )}

          <p className="aviso-medidas">
            Medidas aproximadas para referência; o acompanhamento médico e o
            ultrassom são sempre a fonte individual da gestação.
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
                onChange={(evento) => setFoto(evento.target.files?.[0] ?? null)}
              />

              <label htmlFor="editar-dum">Data da última menstruação</label>
              <input
                id="editar-dum"
                type="date"
                value={dum}
                onChange={(evento) => setDum(evento.target.value)}
              />

              <label htmlFor="editar-dpp">Data prevista do parto</label>
              <input
                id="editar-dpp"
                type="date"
                value={dpp}
                onChange={(evento) => setDpp(evento.target.value)}
              />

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
          {dias.map((dia) => {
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