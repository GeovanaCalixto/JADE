import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Lista = "enxoval" | "mala";

type Item = {
    id: number;
    categoria: string | null;
    item: string;
    quantidade: number;
    pronto: boolean;
    observacoes: string | null;
};

type Props = {
    session: Session;
};

function Preparativos({ session }: Props) {
    const [lista, setLista] = useState<Lista>("enxoval");
    const [itens, setItens] = useState<Item[]>([]);
    const [itemEditando, setItemEditando] = useState<Item | null>(null);
    const [mensagem, setMensagem] = useState("");

    const [item, setItem] = useState("");
    const [categoria, setCategoria] = useState("");
    const [quantidade, setQuantidade] = useState(1);
    const [observacoes, setObservacoes] = useState("");

    useEffect(() => {
        void carregarItens();
        setItemEditando(null);
    }, [lista]);

    async function carregarItens() {
        const { data, error } = await supabase
            .from("preparativos")
            .select("id, categoria, item, quantidade, pronto, observacoes")
            .eq("lista", lista)
            .order("pronto", { ascending: true })
            .order("item", { ascending: true });

        if (error) {
            setMensagem("Não foi possível carregar esta lista agora.");
            return;
        }

        setItens(data ?? []);
    }

    function limparFormulario() {
        setItemEditando(null);
        setItem("");
        setCategoria("");
        setQuantidade(1);
        setObservacoes("");
    }

    function prepararEdicao(atual: Item) {
        setItemEditando(atual);
        setItem(atual.item);
        setCategoria(atual.categoria ?? "");
        setQuantidade(atual.quantidade);
        setObservacoes(atual.observacoes ?? "");
        setMensagem("Você está editando este item.");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function salvarItem(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setMensagem("");

        const dadosItem = {
            item,
            categoria: categoria || null,
            quantidade: Math.max(1, quantidade),
            observacoes: observacoes || null,
        };

        if (itemEditando) {
            const { error } = await supabase
                .from("preparativos")
                .update(dadosItem)
                .eq("id", itemEditando.id);

            if (error) {
                setMensagem("Não foi possível atualizar o item.");
                return;
            }

            limparFormulario();
            setMensagem("Item atualizado.");
            await carregarItens();
            return;
        }

        const { error } = await supabase.from("preparativos").insert({
            ...dadosItem,
            criado_por: session.user.id,
            lista,
        });

        if (error) {
            setMensagem("Não foi possível adicionar o item.");
            return;
        }

        limparFormulario();
        setMensagem("Item adicionado à lista.");
        await carregarItens();
    }

    async function alterarItem(atual: Item) {
        const { error } = await supabase
            .from("preparativos")
            .update({ pronto: !atual.pronto })
            .eq("id", atual.id);

        if (error) {
            setMensagem("Não foi possível alterar este item.");
            return;
        }

        setMensagem(
            atual.pronto
                ? "Item marcado como pendente novamente."
                : "Item marcado como pronto."
        );

        await carregarItens();
    }

    async function excluirItem(atual: Item) {
        const confirmar = window.confirm(
            `Excluir "${atual.item}" da lista? Esta ação não poderá ser desfeita.`
        );

        if (!confirmar) {
            return;
        }

        const { error } = await supabase
            .from("preparativos")
            .delete()
            .eq("id", atual.id);

        if (error) {
            setMensagem("Não foi possível excluir o item.");
            return;
        }

        if (itemEditando?.id === atual.id) {
            limparFormulario();
        }

        setMensagem("Item excluído.");
        await carregarItens();
    }

    const concluidos = itens.filter((atual) => atual.pronto).length;

    return (
        <div className="pagina-saude">
            <p className="sobretitulo">PREPARATIVOS</p>
            <h1>Tudo para a chegada da Jade</h1>

            <p className="texto-introducao">
                Organizem cada detalhe com calma, um item por vez.
            </p>

            <div className="abas-saude">
                <button
                    type="button"
                    className={lista === "enxoval" ? "aba-ativa" : ""}
                    onClick={() => setLista("enxoval")}
                >
                    Enxoval
                </button>

                <button
                    type="button"
                    className={lista === "mala" ? "aba-ativa" : ""}
                    onClick={() => setLista("mala")}
                >
                    Mala da maternidade
                </button>
            </div>

            <p className="progresso-preparativos">
                {concluidos} de {itens.length} itens prontos
            </p>

            <form className="formulario-diario" onSubmit={salvarItem}>
                <h2>
                    {itemEditando ? "Editar item" : "Adicionar novo item"}
                </h2>

                <label htmlFor="item">Item</label>
                <input
                    id="item"
                    value={item}
                    onChange={(evento) => setItem(evento.target.value)}
                    placeholder="Ex.: Body de algodão"
                    required
                />

                <label htmlFor="categoria">Categoria</label>
                <input
                    id="categoria"
                    value={categoria}
                    onChange={(evento) => setCategoria(evento.target.value)}
                    placeholder="Ex.: Roupinhas"
                />

                <label htmlFor="quantidade">Quantidade</label>
                <input
                    id="quantidade"
                    type="number"
                    min="1"
                    value={quantidade}
                    onChange={(evento) =>
                        setQuantidade(Number(evento.target.value))
                    }
                    required
                />

                <label htmlFor="observacoes">Observação</label>
                <textarea
                    id="observacoes"
                    value={observacoes}
                    onChange={(evento) => setObservacoes(evento.target.value)}
                    placeholder="Ex.: Tamanho RN"
                    rows={3}
                />

                <div className="acoes-formulario">
                    <button className="botao-principal">
                        {itemEditando
                            ? "Salvar alterações"
                            : "Adicionar item"}
                    </button>

                    {itemEditando && (
                        <button
                            type="button"
                            className="botao-secundario"
                            onClick={limparFormulario}
                        >
                            Cancelar edição
                        </button>
                    )}
                </div>
            </form>

            <div className="lista-memorias">
                <h2>{lista === "enxoval" ? "Enxoval" : "Mala da maternidade"}</h2>

                {itens.length === 0 ? (
                    <p>Nenhum item adicionado ainda.</p>
                ) : (
                    itens.map((atual) => (
                        <article className="evento-saude" key={atual.id}>
                            <div>
                                <p>{atual.categoria || "Sem categoria"}</p>
                                <h3>{atual.item}</h3>
                                <span>Quantidade: {atual.quantidade}</span>
                                {atual.observacoes && (
                                    <span>{atual.observacoes}</span>
                                )}
                            </div>

                            <div className="acoes-registro">
                                <button
                                    type="button"
                                    className="botao-editar"
                                    onClick={() => prepararEdicao(atual)}
                                >
                                    Editar
                                </button>

                                <button
                                    type="button"
                                    className="botao-concluir"
                                    onClick={() => alterarItem(atual)}
                                >
                                    {atual.pronto ? "Reabrir" : "Marcar pronto"}
                                </button>

                                <button
                                    type="button"
                                    className="botao-excluir"
                                    onClick={() => excluirItem(atual)}
                                >
                                    Excluir
                                </button>
                            </div>
                        </article>
                    ))
                )}
            </div>

            {mensagem && <p className="mensagem-diario">{mensagem}</p>}
        </div>
    );
}

export default Preparativos;