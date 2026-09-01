import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import Saude from "./Saude";
import Preparativos from "./Preparativos";
import Galeria from "./Galeria";
import Gestacao from "./Gestacao";
import Inicio from "./Inicio";
import Financeiro from "./Financeiro";

type Pagina =
    | "inicio"
    | "diario"
    | "saude"
    | "preparativos"
    | "galeria"
    | "gestacao"
    | "financeiro";

type Imagem = {
    id: number;
    arquivo_path: string;
    url: string;
};

type Memoria = {
    id: number;
    titulo: string;
    texto: string;
    data_memoria: string;
    imagens: Imagem[];
};

function App() {
    const [session, setSession] = useState<Session | null>(null);
    const [carregandoSessao, setCarregandoSessao] = useState(true);
    const [pagina, setPagina] = useState<Pagina>("inicio");

    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [mensagemLogin, setMensagemLogin] = useState("");
    const [enviandoLogin, setEnviandoLogin] = useState(false);

    const [memorias, setMemorias] = useState<Memoria[]>([]);
    const [carregandoMemorias, setCarregandoMemorias] = useState(false);
    const [memoriaEditando, setMemoriaEditando] = useState<Memoria | null>(
        null
    );

    const [titulo, setTitulo] = useState("");
    const [texto, setTexto] = useState("");
    const [dataMemoria, setDataMemoria] = useState(
        new Date().toISOString().slice(0, 10)
    );
    const [imagensSelecionadas, setImagensSelecionadas] = useState<File[]>([]);
    const [chaveFotos, setChaveFotos] = useState(0);
    const [mensagemDiario, setMensagemDiario] = useState("");
    const [salvandoMemoria, setSalvandoMemoria] = useState(false);

    useEffect(() => {
        void supabase.auth.getSession().then(({ data }) => {
            setSession(data.session);
            setCarregandoSessao(false);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
            setSession(novaSessao);
            setCarregandoSessao(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (session && pagina === "diario") {
            void carregarMemorias();
        }
    }, [session, pagina]);

    async function entrar(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setMensagemLogin("");
        setEnviandoLogin(true);

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password: senha,
        });

        setEnviandoLogin(false);

        if (error) {
            setMensagemLogin("Não foi possível entrar. Confira o e-mail e a senha.");
            return;
        }

        setSenha("");
    }

    async function sair() {
        await supabase.auth.signOut();
        setPagina("inicio");
    }

    async function carregarMemorias() {
        setCarregandoMemorias(true);

        const { data, error } = await supabase
            .from("diario")
            .select(
                "id, titulo, texto, data_memoria, diario_imagens (id, arquivo_path)"
            )
            .order("data_memoria", { ascending: false });

        setCarregandoMemorias(false);

        if (error) {
            setMensagemDiario("Não foi possível carregar as memórias agora.");
            return;
        }

        const registros = (data ?? []) as Array<{
            id: number;
            titulo: string;
            texto: string;
            data_memoria: string;
            diario_imagens: Array<{ id: number; arquivo_path: string }>;
        }>;

        const memoriasComFotos = await Promise.all(
            registros.map(async (memoria) => {
                const imagens = await Promise.all(
                    (memoria.diario_imagens ?? []).map(async (imagem) => {
                        const { data: link } = await supabase.storage
                            .from("memorias")
                            .createSignedUrl(imagem.arquivo_path, 60 * 60);

                        return {
                            id: imagem.id,
                            arquivo_path: imagem.arquivo_path,
                            url: link?.signedUrl ?? "",
                        };
                    })
                );

                return {
                    id: memoria.id,
                    titulo: memoria.titulo,
                    texto: memoria.texto,
                    data_memoria: memoria.data_memoria,
                    imagens,
                };
            })
        );

        setMemorias(memoriasComFotos);
    }

    function limparFormularioMemoria() {
        setMemoriaEditando(null);
        setTitulo("");
        setTexto("");
        setDataMemoria(new Date().toISOString().slice(0, 10));
        setImagensSelecionadas([]);
        setChaveFotos((valor) => valor + 1);
    }

    function prepararEdicaoMemoria(memoria: Memoria) {
        setMemoriaEditando(memoria);
        setTitulo(memoria.titulo);
        setTexto(memoria.texto);
        setDataMemoria(memoria.data_memoria);
        setImagensSelecionadas([]);
        setChaveFotos((valor) => valor + 1);
        setMensagemDiario("Você está editando esta memória.");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function selecionarFotos(evento: React.ChangeEvent<HTMLInputElement>) {
        const arquivos = Array.from(evento.target.files ?? []);

        if (arquivos.length > 4) {
            setMensagemDiario("Escolha no máximo quatro fotos por memória.");
            return;
        }

        const fotoInvalida = arquivos.some(
            (arquivo) => arquivo.size > 5 * 1024 * 1024
        );

        if (fotoInvalida) {
            setMensagemDiario("Cada foto deve ter no máximo 5 MB.");
            return;
        }

        setMensagemDiario("");
        setImagensSelecionadas(arquivos);
    }

    async function enviarFotos(diarioId: number) {
        if (!session || imagensSelecionadas.length === 0) {
            return false;
        }

        let houveErroNaFoto = false;
        const imagensParaSalvar: Array<{
            diario_id: number;
            arquivo_path: string;
        }> = [];

        for (const [indice, arquivo] of imagensSelecionadas.entries()) {
            const nomeSeguro = arquivo.name.replace(/[^\w.-]/g, "-");
            const caminho = `${session.user.id}/${Date.now()}-${indice}-${nomeSeguro}`;

            const { error: erroUpload } = await supabase.storage
                .from("memorias")
                .upload(caminho, arquivo);

            if (erroUpload) {
                houveErroNaFoto = true;
            } else {
                imagensParaSalvar.push({
                    diario_id: diarioId,
                    arquivo_path: caminho,
                });
            }
        }

        if (imagensParaSalvar.length > 0) {
            const { error: erroImagens } = await supabase
                .from("diario_imagens")
                .insert(imagensParaSalvar);

            if (erroImagens) {
                houveErroNaFoto = true;
            }
        }

        return houveErroNaFoto;
    }

    async function salvarMemoria(evento: FormEvent<HTMLFormElement>) {
        evento.preventDefault();

        if (!session) {
            return;
        }

        setMensagemDiario("");
        setSalvandoMemoria(true);

        if (memoriaEditando) {
            const { error } = await supabase
                .from("diario")
                .update({
                    titulo,
                    texto,
                    data_memoria: dataMemoria,
                })
                .eq("id", memoriaEditando.id);

            if (error) {
                setSalvandoMemoria(false);
                setMensagemDiario("Não foi possível atualizar esta memória.");
                return;
            }

            const houveErroNaFoto = await enviarFotos(memoriaEditando.id);

            setSalvandoMemoria(false);
            limparFormularioMemoria();

            if (houveErroNaFoto) {
                setMensagemDiario(
                    "Memória atualizada, mas uma ou mais fotos não foram enviadas."
                );
            } else {
                setMensagemDiario("Memória atualizada com carinho.");
            }

            await carregarMemorias();
            return;
        }

        const { data: memoriaCriada, error: erroMemoria } = await supabase
            .from("diario")
            .insert({
                autor_id: session.user.id,
                titulo,
                texto,
                data_memoria: dataMemoria,
            })
            .select("id")
            .single();

        if (erroMemoria || !memoriaCriada) {
            setSalvandoMemoria(false);
            setMensagemDiario(
                "Não foi possível guardar a memória. Tente novamente."
            );
            return;
        }

        const houveErroNaFoto = await enviarFotos(memoriaCriada.id);

        setSalvandoMemoria(false);
        limparFormularioMemoria();

        if (houveErroNaFoto) {
            setMensagemDiario(
                "A memória foi guardada, mas uma ou mais fotos não foram enviadas."
            );
        } else {
            setMensagemDiario("Memória guardada com carinho.");
        }

        await carregarMemorias();
    }

    async function excluirMemoria(memoria: Memoria) {
        const confirmar = window.confirm(
            `Excluir a memória "${memoria.titulo}" e todas as fotos dela? Esta ação não poderá ser desfeita.`
        );

        if (!confirmar) {
            return;
        }

        setMensagemDiario("");

        const { error: erroImagens } = await supabase
            .from("diario_imagens")
            .delete()
            .eq("diario_id", memoria.id);

        if (erroImagens) {
            setMensagemDiario("Não foi possível excluir as fotos desta memória.");
            return;
        }

        const { error: erroMemoria } = await supabase
            .from("diario")
            .delete()
            .eq("id", memoria.id);

        if (erroMemoria) {
            setMensagemDiario("Não foi possível excluir esta memória.");
            return;
        }

        const caminhosDasFotos = memoria.imagens.map(
            (imagem) => imagem.arquivo_path
        );

        if (caminhosDasFotos.length > 0) {
            const { error: erroStorage } = await supabase.storage
                .from("memorias")
                .remove(caminhosDasFotos);

            if (erroStorage) {
                setMensagemDiario(
                    "A memória foi excluída, mas algumas fotos não puderam ser removidas."
                );
                await carregarMemorias();
                return;
            }
        }

        if (memoriaEditando?.id === memoria.id) {
            limparFormularioMemoria();
        }

        setMensagemDiario("Memória e fotos excluídas.");
        await carregarMemorias();
    }

    function formatarData(data: string) {
        return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        }).format(new Date(`${data}T12:00:00`));
    }

    if (carregandoSessao) {
        return (
            <main className="app">
                <section className="tela-carregamento">
                    <div className="conteudo-carregamento">
                        <div className="marca-grande">J</div>
                        <h1>Jade</h1>
                        <p>Nossa espera pela Jade</p>
                        <div className="linha-carregamento">
                            <span />
                        </div>
                    </div>
                </section>
            </main>
        );
    }

    if (!session) {
        return (
            <main className="app">
                <section className="tela-login">
                    <div className="cartao-login">
                        <div className="marca-grande marca-login">J</div>
                        <p className="sobretitulo">JADE</p>
                        <h1>Bem-vinda</h1>
                        <p className="texto-login">
                            Um espaço especial para acompanhar cada momento da
                            nossa espera.
                        </p>

                        <form className="formulario-login" onSubmit={entrar}>
                            <label htmlFor="email">E-mail</label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(evento) =>
                                    setEmail(evento.target.value)
                                }
                                required
                            />

                            <label htmlFor="senha">Senha</label>
                            <input
                                id="senha"
                                type="password"
                                value={senha}
                                onChange={(evento) =>
                                    setSenha(evento.target.value)
                                }
                                required
                            />

                            <button
                                className="botao-principal"
                                disabled={enviandoLogin}
                            >
                                {enviandoLogin ? "Entrando..." : "Entrar"}
                            </button>

                            {mensagemLogin && (
                                <p className="mensagem-erro">
                                    {mensagemLogin}
                                </p>
                            )}
                        </form>
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main className="app">
            <section className="area-privada">
                <header className="topo">
                    <button
                        className="marca"
                        onClick={() => setPagina("inicio")}
                    >
                        <span className="marca-pequena">J</span>
                        <span>
                            <strong>JADE</strong>
                            <small>Nossa espera pela Jade</small>
                        </span>
                    </button>

                    <button className="botao-sair" onClick={sair}>
                        Sair
                    </button>
                </header>

                {pagina === "inicio" ? (
                    <Inicio
                        session={session}
                        onEditarGestacao={() => setPagina("gestacao")}
                        onAbrirDiario={() => setPagina("diario")}
                        onAbrirSaude={() => setPagina("saude")}
                        onAbrirPreparativos={() => setPagina("preparativos")}
                        onAbrirGaleria={() => setPagina("galeria")}
                        onAbrirFinanceiro={() => setPagina("financeiro")}
                    />
                ) : pagina === "diario" ? (
                    <div className="pagina-diario">
                        <button
                            className="voltar"
                            onClick={() => setPagina("inicio")}
                        >
                            ← Voltar ao início
                        </button>

                        <p className="sobretitulo">DIÁRIO DA GESTAÇÃO</p>
                        <h1>Memórias para a Jade</h1>
                        <p className="texto-introducao">
                            Registrem sentimentos, descobertas e momentos que
                            merecem ser lembrados.
                        </p>

                        <form
                            className="formulario-diario"
                            onSubmit={salvarMemoria}
                        >
                            <h2>
                                {memoriaEditando
                                    ? "Editar memória"
                                    : "Guardar uma memória"}
                            </h2>

                            <label htmlFor="titulo">Título da memória</label>
                            <input
                                id="titulo"
                                value={titulo}
                                onChange={(evento) =>
                                    setTitulo(evento.target.value)
                                }
                                placeholder="Ex.: Hoje ouvimos o coraçãozinho"
                                required
                            />

                            <label htmlFor="data">Data</label>
                            <input
                                id="data"
                                type="date"
                                value={dataMemoria}
                                onChange={(evento) =>
                                    setDataMemoria(evento.target.value)
                                }
                                required
                            />

                            <label htmlFor="texto">O que aconteceu?</label>
                            <textarea
                                id="texto"
                                value={texto}
                                onChange={(evento) =>
                                    setTexto(evento.target.value)
                                }
                                placeholder="Escreva este momento com carinho..."
                                rows={6}
                                required
                            />

                            <label htmlFor="fotos">
                                {memoriaEditando
                                    ? "Adicionar novas fotos"
                                    : "Fotos deste momento"}
                            </label>
                            <input
                                key={chaveFotos}
                                id="fotos"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                multiple
                                onChange={selecionarFotos}
                            />

                            {imagensSelecionadas.length > 0 && (
                                <p className="fotos-selecionadas">
                                    {imagensSelecionadas.length} foto(s)
                                    selecionada(s).
                                </p>
                            )}

                            <div className="acoes-formulario">
                                <button
                                    className="botao-principal"
                                    disabled={salvandoMemoria}
                                >
                                    {salvandoMemoria
                                        ? "Salvando..."
                                        : memoriaEditando
                                          ? "Salvar alterações"
                                          : "Guardar memória"}
                                </button>

                                {memoriaEditando && (
                                    <button
                                        type="button"
                                        className="botao-secundario"
                                        onClick={limparFormularioMemoria}
                                    >
                                        Cancelar edição
                                    </button>
                                )}
                            </div>

                            {mensagemDiario && (
                                <p className="mensagem-diario" role="status">
                                    {mensagemDiario}
                                </p>
                            )}
                        </form>

                        <div className="lista-memorias">
                            <h2>Memórias guardadas</h2>

                            {carregandoMemorias ? (
                                <p>Carregando memórias...</p>
                            ) : memorias.length === 0 ? (
                                <p>
                                    A primeira memória da Jade pode começar
                                    agora.
                                </p>
                            ) : (
                                memorias.map((memoria) => {
                                    const imagensVisiveis =
                                        memoria.imagens.filter(
                                            (imagem) => imagem.url
                                        );

                                    return (
                                        <article
                                            className="memoria"
                                            key={memoria.id}
                                        >
                                            <p>
                                                {formatarData(
                                                    memoria.data_memoria
                                                )}
                                            </p>
                                            <h3>{memoria.titulo}</h3>
                                            <span>{memoria.texto}</span>

                                            {imagensVisiveis.length > 0 && (
                                                <div className="galeria-memoria">
                                                    {imagensVisiveis.map(
                                                        (imagem) => (
                                                            <a
                                                                href={imagem.url}
                                                                key={imagem.id}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                            >
                                                                <img
                                                                    src={
                                                                        imagem.url
                                                                    }
                                                                    alt={`Foto: ${memoria.titulo}`}
                                                                />
                                                            </a>
                                                        )
                                                    )}
                                                </div>
                                            )}

                                            <div className="acoes-registro">
                                                <button
                                                    type="button"
                                                    className="botao-editar"
                                                    onClick={() =>
                                                        prepararEdicaoMemoria(
                                                            memoria
                                                        )
                                                    }
                                                >
                                                    Editar
                                                </button>

                                                <button
                                                    type="button"
                                                    className="botao-excluir"
                                                    onClick={() =>
                                                        excluirMemoria(memoria)
                                                    }
                                                >
                                                    Excluir
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })
                            )}
                        </div>
                    </div>
                ) : pagina === "preparativos" ? (
                    <Preparativos session={session} />
                ) : pagina === "galeria" ? (
                    <Galeria session={session} />
                ) : pagina === "gestacao" ? (
                    <Gestacao session={session} />
                ) : pagina === "financeiro" ? (
                    <Financeiro session={session} />
                ) : (
                    <Saude session={session} />
                )}
            </section>
        </main>
    );
}

export default App;