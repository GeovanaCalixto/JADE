import { useEffect, useMemo, useState } from "react";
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
    onEditarGestacao: () => void;
    onAbrirDiario: () => void;
    onAbrirSaude: () => void;
    onAbrirPreparativos: () => void;
    onAbrirGaleria: () => void;
    onAbrirFinanceiro: () => void;
};

const ilustracaoBarriga =
    "https://openmoji.org/data/color/svg/1F930.svg";

const animais = [
    {
        inicio: 1,
        fim: 8,
        nome: "Pintinho",
        imagem: "https://openmoji.org/data/color/svg/1F423.svg",
        tamanho: "até cerca de 1,6 cm",
        peso: "ainda muito pequeno",
    },
    {
        inicio: 9,
        fim: 12,
        nome: "Coelhinho",
        imagem: "https://openmoji.org/data/color/svg/1F430.svg",
        tamanho: "cerca de 5 a 6 cm",
        peso: "aproximadamente 10 a 15 g",
    },
    {
        inicio: 13,
        fim: 16,
        nome: "Raposinha",
        imagem: "https://openmoji.org/data/color/svg/1F98A.svg",
        tamanho: "cerca de 12 a 16 cm",
        peso: "aproximadamente 80 a 120 g",
    },
    {
        inicio: 17,
        fim: 20,
        nome: "Gatinho",
        imagem: "https://openmoji.org/data/color/svg/1F431.svg",
        tamanho: "cerca de 20 a 25 cm",
        peso: "aproximadamente 200 a 300 g",
    },
    {
        inicio: 21,
        fim: 24,
        nome: "Pandinha",
        imagem: "https://openmoji.org/data/color/svg/1F43C.svg",
        tamanho: "cerca de 27 a 30 cm",
        peso: "aproximadamente 500 a 650 g",
    },
    {
        inicio: 25,
        fim: 27,
        nome: "Koalinha",
        imagem: "https://openmoji.org/data/color/svg/1F428.svg",
        tamanho: "cerca de 35 cm da cabeça aos pés",
        peso: "aproximadamente 800 a 900 g",
    },
    {
        inicio: 28,
        fim: 28,
        nome: "Koalinha",
        imagem: "https://openmoji.org/data/color/svg/1F428.svg",
        tamanho: "aproximadamente 37,5 cm da cabeça aos pés",
        peso: "aproximadamente 1.000 g",
    },
    {
        inicio: 29,
        fim: 32,
        nome: "Elefantinho",
        imagem: "https://openmoji.org/data/color/svg/1F418.svg",
        tamanho: "cerca de 38 a 43 cm",
        peso: "aproximadamente 1,1 a 1,7 kg",
    },
    {
        inicio: 33,
        fim: 36,
        nome: "Ursinho",
        imagem: "https://openmoji.org/data/color/svg/1F43B.svg",
        tamanho: "cerca de 43 a 47 cm",
        peso: "aproximadamente 1,9 a 2,6 kg",
    },
    {
        inicio: 37,
        fim: 42,
        nome: "Cervo bebê",
        imagem: "https://openmoji.org/data/color/svg/1F98C.svg",
        tamanho: "cerca de 48 a 52 cm",
        peso: "aproximadamente 2,8 a 3,6 kg",
    },
];

function criarDataLocal(valor: string) {
    const [ano, mes, dia] = valor.split("-").map(Number);
    return new Date(ano, mes - 1, dia, 12);
}

function textoData(data: Date) {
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

function calcularAcompanhamento(
    dum: string | null,
    dpp: string | null
) {
    let inicio: Date;
    let previsaoParto: Date;

    if (dpp) {
        previsaoParto = criarDataLocal(dpp);
        inicio = adicionarDias(previsaoParto, -280);
    } else if (dum) {
        inicio = criarDataLocal(dum);
        previsaoParto = adicionarDias(inicio, 280);
    } else {
        return null;
    }

    const hoje = new Date();
    hoje.setHours(12, 0, 0, 0);

    const diasSemLimite = Math.round(
        (hoje.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)
    );

    const diasPassados = Math.min(Math.max(diasSemLimite, 0), 280);
    const semanas = Math.floor(diasPassados / 7);
    const dias = diasPassados % 7;
    const diasRestantes = Math.max(280 - diasPassados, 0);

    return {
        dpp: textoData(previsaoParto),
        diaGestacao: diasPassados,
        semanas,
        dias,
        diasRestantes,
        porcentagem: (diasPassados / 280) * 100,
        trimestre: semanas >= 28 ? 3 : semanas >= 14 ? 2 : 1,
        semanaReferencia: Math.min(Math.max(semanas || 1, 1), 42),
    };
}

function textoSemana(semanas: number, dias: number) {
    return `${semanas} semana${semanas === 1 ? "" : "s"} e ${dias} dia${dias === 1 ? "" : "s"
        }`;
}

function textoPeriodo(totalDias: number) {
    const semanas = Math.floor(totalDias / 7);
    const dias = totalDias % 7;

    if (semanas === 0) {
        return `${dias} dia${dias === 1 ? "" : "s"}`;
    }

    if (dias === 0) {
        return `${semanas} semana${semanas === 1 ? "" : "s"}`;
    }

    return `${semanas} semana${semanas === 1 ? "" : "s"} e ${dias} dia${dias === 1 ? "" : "s"
        }`;
}

function Inicio({
    onEditarGestacao,
    onAbrirDiario,
    onAbrirSaude,
    onAbrirPreparativos,
    onAbrirGaleria,
    onAbrirFinanceiro,
}: Props) {
    const [perfil, setPerfil] = useState<Perfil | null>(null);
    const [fotoUrl, setFotoUrl] = useState("");
    const [eventos, setEventos] = useState<Evento[]>([]);
    const [mes, setMes] = useState(
        new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    );

    useEffect(() => {
        void carregarDados();
    }, []);

    async function carregarDados() {
        const [{ data: perfilData }, { data: eventosData }] = await Promise.all([
            supabase
                .from("gestacao_perfil")
                .select(
                    "nome_bebe, foto_path, data_ultima_menstruacao, data_prevista_parto"
                )
                .eq("id", true)
                .maybeSingle(),
            supabase
                .from("consultas")
                .select("id, titulo, tipo, data_evento")
                .order("data_evento", { ascending: true }),
        ]);

        const perfilAtual = perfilData as Perfil | null;
        setPerfil(perfilAtual);
        setEventos((eventosData ?? []) as Evento[]);

        if (perfilAtual?.foto_path) {
            const { data: link } = await supabase.storage
                .from("gestacao-perfil")
                .createSignedUrl(perfilAtual.foto_path, 60 * 60);

            setFotoUrl(link?.signedUrl ?? "");
        }
    }

    const acompanhamento = useMemo(
        () =>
            calcularAcompanhamento(
                perfil?.data_ultima_menstruacao ?? null,
                perfil?.data_prevista_parto ?? null
            ),
        [perfil]
    );

    const animal = useMemo(() => {
        if (!acompanhamento) {
            return null;
        }

        return animais.find(
            (item) =>
                acompanhamento.semanaReferencia >= item.inicio &&
                acompanhamento.semanaReferencia <= item.fim
        );
    }, [acompanhamento]);

    const diasCalendario = useMemo(() => {
        const primeiroDia = new Date(mes.getFullYear(), mes.getMonth(), 1);
        const inicio = new Date(primeiroDia);
        inicio.setDate(primeiroDia.getDate() - primeiroDia.getDay());

        return Array.from({ length: 42 }, (_, indice) => {
            const dia = new Date(inicio);
            dia.setDate(inicio.getDate() + indice);
            return dia;
        });
    }, [mes]);

    function formatarData(data: string | null) {
        if (!data) {
            return "Não informada";
        }

        return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        }).format(criarDataLocal(data));
    }

    return (
        <div className="inicio-jade">
            <section className="painel-gestacao">
                {perfil ? (
                    <>
                        <div className="painel-topo">
                            <div className="painel-foto">
                                {fotoUrl ? (
                                    <img src={fotoUrl} alt={`Foto de ${perfil.nome_bebe}`} />
                                ) : (
                                    <span>J</span>
                                )}
                            </div>

                            <div className="painel-titulo">
                                <p>ACOMPANHAMENTO DA GESTAÇÃO</p>
                                <h1>{perfil.nome_bebe}</h1>

                                <span>
                                    {acompanhamento
                                        ? `${textoSemana(
                                            acompanhamento.semanas,
                                            acompanhamento.dias
                                        )} · ${acompanhamento.trimestre}º trimestre`
                                        : "Configure as datas para acompanhar"}
                                </span>

                                <button
                                    className="botao-editar-gestacao"
                                    type="button"
                                    onClick={onEditarGestacao}
                                >
                                    Editar
                                </button>
                            </div>
                        </div>

                        {acompanhamento && (
                            <div className="painel-conteudo">
                                <div className="painel-coluna-principal">
                                    <div className="painel-progresso">
                                        <div>
                                            <p>CAMINHO ATÉ A CHEGADA</p>
                                            <strong>
                                                Faltam {textoPeriodo(acompanhamento.diasRestantes)}
                                            </strong>
                                            <span>
                                                Dia {acompanhamento.diaGestacao} de 280 ·{" "}
                                                {Math.round(acompanhamento.porcentagem)}% concluído
                                            </span>
                                        </div>

                                        <img
                                            className="ilustracao-barriga"
                                            src="onca-mae.png"
                                            alt="Ilustração de uma onça-pintada grávida"
                                        />


                                        <div className="barra-progresso">
                                            <span
                                                style={{
                                                    width: `${Math.max(
                                                        2,
                                                        Math.min(acompanhamento.porcentagem, 100)
                                                    )}%`,
                                                }}
                                            />
                                        </div>
                                    </div>

                                    {animal && (
                                        <div className="painel-animal">
                                            <img src={animal.imagem} alt={animal.nome} />

                                            <div>
                                                <p>
                                                    REFERÊNCIA DA {acompanhamento.semanaReferencia}ª
                                                    SEMANA: {animal.nome}
                                                </p>
                                                <strong>{animal.tamanho}</strong>
                                                <span>Peso de referência: {animal.peso}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="datas-gestacao">
                                    <div>
                                        <span>Última menstruação</span>
                                        <strong>
                                            {formatarData(perfil.data_ultima_menstruacao)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Previsão de parto</span>
                                        <strong>{formatarData(acompanhamento.dpp)}</strong>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="gestacao-vazia">
                        <div>
                            <p>ACOMPANHAMENTO DA GESTAÇÃO</p>
                            <h1>Vamos começar a história da Jade?</h1>
                            <span>
                                Configure o nome, a foto e uma data de referência para ver a
                                evolução semanal aqui no início.
                            </span>
                        </div>

                        <button
                            className="botao-principal"
                            type="button"
                            onClick={onEditarGestacao}
                        >
                            Configurar gestação
                        </button>
                    </div>
                )}
            </section>

            <section className="atalhos-inicio">
                <button className="atalho" type="button" onClick={onAbrirDiario}>
                    <span>✦</span>
                    <div>
                        <strong>Diário</strong>
                        <small>Memórias da gestação</small>
                    </div>
                </button>

                <button className="atalho" type="button" onClick={onAbrirSaude}>
                    <span>◷</span>
                    <div>
                        <strong>Saúde</strong>
                        <small>Consultas e cuidados</small>
                    </div>
                </button>

                <button
                    className="atalho"
                    type="button"
                    onClick={onAbrirPreparativos}
                >
                    <span>□</span>
                    <div>
                        <strong>Preparativos</strong>
                        <small>Enxoval e maternidade</small>
                    </div>
                </button>

                <button className="atalho" type="button" onClick={onAbrirGaleria}>
                    <span>◉</span>
                    <div>
                        <strong>Registros</strong>
                        <small>Fotos e ultrassons</small>
                    </div>
                </button>

                <button
                    className="atalho"
                    type="button"
                    onClick={onAbrirFinanceiro}
                >
                    <span>R$</span>
                    <div>
                        <strong>Financeiro</strong>
                        <small>Gastos e planejamento</small>
                    </div>
                </button>
            </section>

            <section className="calendario-inicio">
                <div className="cabecalho-calendario">
                    <div>
                        <p className="sobretitulo">AGENDA DO MÊS</p>
                        <h2>
                            {new Intl.DateTimeFormat("pt-BR", {
                                month: "long",
                                year: "numeric",
                            }).format(mes)}
                        </h2>
                    </div>

                    <div className="navegacao-calendario">
                        <button
                            type="button"
                            onClick={() =>
                                setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))
                            }
                        >
                            ←
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))
                            }
                        >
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
                        const data = textoData(dia);
                        const eventosDoDia = eventos.filter(
                            (evento) => evento.data_evento === data
                        );

                        return (
                            <div
                                className={`dia-calendario ${dia.getMonth() !== mes.getMonth() ? "fora-do-mes" : ""
                                    }`}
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

                <button
                    className="link-agenda"
                    type="button"
                    onClick={onAbrirSaude}
                >
                    Ver e organizar agenda de Saúde →
                </button>
            </section>
        </div>
    );
}

export default Inicio;