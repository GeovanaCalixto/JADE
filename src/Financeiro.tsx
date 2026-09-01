import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Lancamento = {
    id: number;
    descricao: string;
    categoria: "enxoval" | "saude" | "maternidade" | "casa" | "outros";
    valor: number;
    data_lancamento: string;
    pago: boolean;
    observacoes: string | null;
};

type Props = {
    session: Session;
};

function Financeiro({ session }: Props) {
    const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
    const [descricao, setDescricao] = useState("");
    const [categoria, setCategoria] =
        useState<Lancamento["categoria"]>("enxoval");
    const [valor, setValor] = useState("");
    const [dataLancamento, setDataLancamento] = useState(
        new Date().toISOString().slice(0, 10)
    );
    const [pago, setPago] = useState(false);
    const [observacoes, setObservacoes] = useState("");
    const [mesResumo, setMesResumo] = useState(
        new Date().toISOString().slice(0, 7)
    );
    const [mensagem, setMensagem] = useState("");

    useEffect(() => {
        void carregarLancamentos();
    }, []);

    async function carregarLancamentos() {
        const { data } = await supabase
            .from("financeiro")
            .select("*")
            .order("data_lancamento", { ascending: false });

        setLancamentos((data ?? []) as Lancamento[]);
    }

    async function adicionarLancamento(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();

        const valorNumerico = Number(valor.replace(",", "."));

        if (!valorNumerico || valorNumerico <= 0) {
            setMensagem("Informe um valor maior que zero.");
            return;
        }

        const { error } = await supabase.from("financeiro").insert({
            criado_por: session.user.id,
            descricao,
            categoria,
            valor: valorNumerico,
            data_lancamento: dataLancamento,
            pago,
            observacoes: observacoes || null,
        });

        if (error) {
            setMensagem("Não foi possível adicionar este lançamento.");
            return;
        }

        setDescricao("");
        setCategoria("enxoval");
        setValor("");
        setDataLancamento(new Date().toISOString().slice(0, 10));
        setPago(false);
        setObservacoes("");
        setMensagem("Lançamento adicionado.");
        await carregarLancamentos();
    }

    async function alterarPagamento(item: Lancamento) {
        await supabase
            .from("financeiro")
            .update({ pago: !item.pago })
            .eq("id", item.id);

        await carregarLancamentos();
    }

    async function excluirLancamento(item: Lancamento) {
        const confirmou = window.confirm(
            `Excluir "${item.descricao}"? Essa ação não pode ser desfeita.`
        );

        if (!confirmou) return;

        const { error } = await supabase
            .from("financeiro")
            .delete()
            .eq("id", item.id);

        if (error) {
            setMensagem("Não foi possível excluir este lançamento.");
            return;
        }

        setMensagem("Lançamento excluído.");
        await carregarLancamentos();
    }

    const resumo = useMemo(() => {
        const lancamentosDoMes = lancamentos.filter((item) =>
            item.data_lancamento.startsWith(mesResumo)
        );

        return {
            total: lancamentosDoMes.reduce(
                (soma, item) => soma + Number(item.valor),
                0
            ),
            pendente: lancamentosDoMes
                .filter((item) => !item.pago)
                .reduce((soma, item) => soma + Number(item.valor), 0),
            quantidade: lancamentosDoMes.length,
        };
    }, [lancamentos, mesResumo]);

    function valorFormatado(valorAtual: number) {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(valorAtual);
    }

    function dataFormatada(data: string) {
        return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        }).format(new Date(`${data}T12:00:00`));
    }

    return (
        <div className="pagina-financeiro">
            <p className="sobretitulo">FINANCEIRO</p>
            <h1>Planejamento da Jade</h1>

            <p className="texto-introducao">
                Acompanhem os gastos e os próximos itens com tranquilidade.
            </p>

            <label className="seletor-mes" htmlFor="mes-resumo">
                Resumo de qual mês?
                <input
                    id="mes-resumo"
                    type="month"
                    value={mesResumo}
                    onChange={(evento) => setMesResumo(evento.target.value)}
                />
            </label>

            <section className="resumo-financeiro">
                <article>
                    <span>Total do mês</span>
                    <strong>{valorFormatado(resumo.total)}</strong>
                </article>

                <article>
                    <span>Pendente</span>
                    <strong>{valorFormatado(resumo.pendente)}</strong>
                </article>

                <article>
                    <span>Lançamentos</span>
                    <strong>{resumo.quantidade}</strong>
                </article>
            </section>

            <form className="formulario-diario" onSubmit={adicionarLancamento}>
                <label htmlFor="descricao-financeira">Descrição</label>
                <input
                    id="descricao-financeira"
                    value={descricao}
                    onChange={(evento) => setDescricao(evento.target.value)}
                    placeholder="Ex.: Fraldas"
                    required
                />

                <label htmlFor="categoria-financeira">Categoria</label>
                <select
                    id="categoria-financeira"
                    value={categoria}
                    onChange={(evento) =>
                        setCategoria(evento.target.value as Lancamento["categoria"])
                    }
                >
                    <option value="enxoval">Enxoval</option>
                    <option value="saude">Saúde</option>
                    <option value="maternidade">Maternidade</option>
                    <option value="casa">Casa</option>
                    <option value="outros">Outros</option>
                </select>

                <label htmlFor="valor-financeiro">Valor</label>
                <input
                    id="valor-financeiro"
                    inputMode="decimal"
                    value={valor}
                    onChange={(evento) => setValor(evento.target.value)}
                    placeholder="Ex.: 89,90"
                    required
                />

                <label htmlFor="data-financeira">Data</label>
                <input
                    id="data-financeira"
                    type="date"
                    value={dataLancamento}
                    onChange={(evento) => setDataLancamento(evento.target.value)}
                    required
                />

                <label className="campo-checkbox" htmlFor="pago-financeiro">
                    <input
                        id="pago-financeiro"
                        type="checkbox"
                        checked={pago}
                        onChange={(evento) => setPago(evento.target.checked)}
                    />
                    Este item já está pago
                </label>

                <label htmlFor="observacoes-financeiras">Observação</label>
                <textarea
                    id="observacoes-financeiras"
                    value={observacoes}
                    onChange={(evento) => setObservacoes(evento.target.value)}
                    placeholder="Ex.: Comprar antes da maternidade."
                    rows={3}
                />

                <button className="botao-principal">Adicionar lançamento</button>

                {mensagem && <p className="mensagem-diario">{mensagem}</p>}
            </form>

            <div className="lista-memorias">
                <h2>Lançamentos registrados</h2>

                {lancamentos.length === 0 ? (
                    <p>Nenhum lançamento registrado ainda.</p>
                ) : (
                    lancamentos.map((item) => (
                        <article className="lancamento-financeiro" key={item.id}>
                            <div>
                                <p>
                                    {item.categoria} · {dataFormatada(item.data_lancamento)}
                                </p>
                                <h3>{item.descricao}</h3>
                                <strong>{valorFormatado(Number(item.valor))}</strong>
                                {item.observacoes && <span>{item.observacoes}</span>}
                            </div>

                            <div className="acoes-financeiro">
                                <button
                                    className="botao-concluir"
                                    type="button"
                                    onClick={() => alterarPagamento(item)}
                                >
                                    {item.pago ? "Pago ✓" : "Marcar pago"}
                                </button>

                                <button
                                    className="botao-excluir"
                                    type="button"
                                    onClick={() => excluirLancamento(item)}
                                >
                                    Excluir
                                </button>
                            </div>
                        </article>
                    ))
                )}
            </div>
        </div>
    );
}

export default Financeiro;