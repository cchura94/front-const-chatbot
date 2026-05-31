import axios from "axios";
import { useEffect, useState } from "react";


function BotBuilder({botId}){

    const [nodes, setNodes] = useState([])
    const [activeNodeId, setActivoNodeId] = useState(null);
    const [botPrompt, setBotPrompt] = useState("")

    useEffect(() => {
        if(botId){
            obtenerNodos()
            obtenerConfiguracionBot()
        }else{
            console.log("No se recibió un BotId Válido")
        }
    }, [botId])

    async function obtenerNodos(){
        const res = await axios.get("http://127.0.0.1:3000/api/chatbot/nodes?botId="+botId);
        setNodes(res.data);
        if(res.data.length > 0){
            setActivoNodeId(res.data[0].id);
        }
    }

    async function obtenerConfiguracionBot(){
        const res = await axios.get("http://127.0.0.1:3000/api/bots/"+botId);
        setBotPrompt(res.data.prompt || "");
    }

    


    const activeNode = nodes.find(n => n.id === activeNodeId);

    const updateLocalNode = (field, value) => {
        setNodes(nodes.map(n => n.id === activeNodeId?{...n, [field]:value}:n))
    }

    const updateLocalOption = (optId, field, value) => {
        const updateNodes = nodes.map(n => {
            if(n.id === activeNodeId){
                return {
                    ...n,
                    opciones: n.opciones.map(o => o.id === optId?{...o, [field]: value}: o)
                }
            }
            return n;
        });

        setNodes(updateNodes);
    }

    const changeOptionType = (optId, type) => {
        const updateNodes = nodes.map(n => {
                return {
                    ...n, opciones: n.opciones.map(o => {
                        if(o.id === optId){
                            if(type === 'submenu') return {...o, next_node_id: nodes[0]?.id || null, respuesta: null};
                            return {...o, next_node_id:null, respuesta: {type, body: "", url: ""}}
                        }
                        return o
                    })
                }
            return n;
        });

        setNodes(updateNodes);
    }


    const handleSaveChanges = async () => {
        try {
            await axios.put(`http://127.0.0.1:3000/api/bots/${botId}`, {prompt: botPrompt});
            await axios.put(`http://127.0.0.1:3000/api/chatbot/nodes/${activeNode?.id}`, {mensaje: activeNode?.mensaje});

            const optionPromise = activeNode.opciones.map(opt => {
                if(opt.id && typeof opt.id === 'number'){
                    return axios.put(`http://127.0.0.1:3000/api/chatbot/options/${opt.id}`, opt)
                }else{
                    const {id, ...newData} = opt;
                    return axios.post(`http://127.0.0.1:3000/api/chatbot/options`, opt)
                }
            })

            await Promise.all(optionPromise);

            obtenerNodos()
            alert("Cambios Guardados con éxito")

        } catch (error) {
            alert("Error al guardar los cambios")
        }
    }

    const hanldeCreateNewNode = async() => {
        const newNodeNombre = prompt("Ingrese el nombre del nuevo menú (reclamo, horarios)");
        if(!newNodeNombre) return;

        const nodeId = newNodeNombre.toLowerCase().trim().replace(/\s+/g, "_");
        if(nodes.find(n => n.node_key === nodeId)){
            return alert("Ya existe un nodo con ese nombre")
        }

        const newNodeData = {
            node_key: nodeId,
            mensaje: "Escribe aquí el mensaje de este nuevo nodo",
            tipo_mensaje: "text",
            botId: botId
        }


        try {
            const res = await axios.post(`http://127.0.0.1:3000/api/chatbot/nodes`, newNodeData);

            const nodeConOpcionesVacias = {...res.data, opciones: []};

            setNodes([...nodes, nodeConOpcionesVacias]);
            setActivoNodeId(res.data.id);
            alert("Nodo "+nodeId+" Creado")
        } catch (error) {
            alert("Error al crear el nodo en la BD");
        }
    }

    const handleAddOption = () => {
        let res = `${Date.now()}`;

        const newOption =  {
            // id: res,
            key: "X",
            text: "Nueva Opción",
            chatbotNodeId: activeNodeId,
            next_node_id: null,
            respuesta: {
                type: "text",
                body: "Mensaje de respuesta"
            }
        }

        setNodes(nodes.map(n =>n.id === activeNodeId?{...n, opciones: [...(n.opciones || []), newOption]}: n));
    }

    return (
        <>
            <div className="flex flex-col lg:flex-row gap-6 p-4 bg-[#ffffff] h-screen overflow-hidden">
                <div className="flex-1 overflow-y-auto pr-4 space-y-6 custom-scrollbar">
                    <header className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border">
                        <div>
                            <h2>Configuración del Bot</h2>
                            <p>Nodo Activo: {activeNode?.node_key}</p>
                        </div>
                        <button className="px-6 py-3 rounded-xl text-sm shadow-lg flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200" onClick={handleSaveChanges}>Guardar Cambios</button>
                    </header>
                    <div className="flex gap-2 overflow-x-auto py-2">
                        {nodes.map(node => (
                            <button key={node.id} onClick={() => setActivoNodeId(node.id)} className={`px-4 p-2 rounded-xl text-xs font-bold border-2 ${activeNodeId===node.id?'bg-slate-900 border-slate-900 text-white':'bg-white border-slate-100 text-slate-400 hover:border-indigo-200'}`}>{node.node_key}</button>
                        ))}
                        <button className="px-4 py-2 rounded-xl text-xs font-black border-2 border-dashed border-indigo-300 text-indigo-600 hover:bg-indigo-50" onClick={hanldeCreateNewNode}>Nuevo Flujo</button>
                    </div>

                    <div>
                        <div className="flex  justify-between items-center">
                            <label htmlFor="">Mensaje de Bienvenida</label>
                            <span>Flujo: {activeNode?.node_key}</span>
                        </div>
                        <textarea className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl" value={activeNode?.mensaje} onChange={(e) => updateLocalNode('mensaje', e.target.value)}></textarea>
                    </div>

                    <div className="bg-indigo-50 p-6 rounded-3xl border-2 shadow-sm border-indigo-100 space-y-3">
                        <div className="flex  justify-between items-center">
                            <label htmlFor="">Personalidad de la IA (System Prompt)</label>
                            <span>Flujo: {activeNode?.node_key}</span>
                        </div>
                        <textarea className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl" value={botPrompt} onChange={(e) => setBotPrompt(e.target.value)}></textarea>
                        <p>Este Prompt para las respuestas de la IA</p>
                    </div>

                    <div className="space-y-4">
                        <h3>Opciones del Menú</h3>
                        <button className="bg-indigo-600 text-white px-4 py-2 rounded-full text-xs hover:bg-indigo-700" onClick={handleAddOption}>Añadir Opción</button>
                    </div>

                    {activeNode?.opciones?.map((opt) => (
                        <div key={opt.id} className="group bg-white border-2 border-slate-100 rounded-3xl p-5 hover:border-indigo-200 shadow-sm">
                            <div className="grid grid-cols-12 gap-4 mb-5">
                                <div className="col-span-2">
                                    <input type="text" value={opt.key} className="w-full bg-slate-50 border-none rounded-lg p-2 text-center font-black text-indigo-600" onChange={(e) => updateLocalOption(opt.id, 'key', e.target.value)} />
                                </div>
                                <div className="col-span-9">
                                    <input type="text" value={opt.text} className="w-full bg-slate-50 border-none rounded-lg p-2 text-center font-black text-indigo-600" onChange={(e) => updateLocalOption(opt.id, 'text', e.target.value)} />
                                </div>
                                <div>
                                    <button>❌</button>
                                </div>
                            </div>
                            <div className="bg-[#fcfcfc] border border-indigo-50 p-4 rounded-2xl space-y-4" >
                                <div className="flex items-center gap-3">
                                    <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                                        *
                                    </div>
                                    <select value={opt.next_node_id?'submenu': opt.respuesta?.type} className="p-2 rounded-lg text-indigo-600" onChange={(e) => changeOptionType(opt.id, e.target.value)}>
                                        <option value="text">Enviar Texto</option>
                                        <option value="image">Enviar Imagen</option>
                                        <option value="location">Enviar Ubicación</option>
                                        <option value="document">Enviar Documento</option>
                                        <option value="submenu">Enviar a Otro SubMenu</option>
                                    </select>

                                    <div className="pt-2 border-t border-slate-100">
                                        {opt.next_node_id?(
                                            <div className="space-y-2">
                                                <label htmlFor="">Node Destino</label>
                                                <select className="w-full p-2 bg-white border-slate-200 rounded-lg text-sm" value={opt.next_node_id} onChange={(e) => updateLocalOption(opt.id, 'next_node_id', e.target.value)}>
                                                    {nodes.map(n => <option key={n.id} value={n.id}>{n.node_key}</option>)}
                                                    
                                                </select>

                                            </div>
                                        ):(
                                            <div className="space-y-3">
                                                {opt.respuesta?.type === 'text' && (
                                                    <input type="text" className="w-full p-2 bg-white border rounded-lg text-sm" value={opt.respuesta?.body} onChange={(e) => updateLocalOption(opt.id, 'respuesta', {...opt.respuesta, body: e.target.value})} placeholder="Ingrese Texto"/>
                                                )}
                                                {(opt.respuesta?.type === 'image' || opt.respuesta?.type === 'document') && (
                                                    <div className="space-y-2">
                                                        <input type="text" className="w-full p-2 bg-white border rounded-lg text-sm" value={opt.respuesta?.link} onChange={(e) => updateLocalOption(opt.id, 'respuesta', {...opt.respuesta, link: e.target.value})} />
                                                        <textarea className="w-full p-2 bg-white border rounded-lg text-sm" placeholder="Ingrese Caption" onChange={(e) => updateLocalOption(opt.id, 'respuesta', {...opt.respuesta, caption: e.target.value})}>{opt.respuesta?.caption}</textarea>                                                        
                                                    </div>
                                                )}
                                                {opt.respuesta?.type === 'location' && (
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <input type="text" className="w-full p-2 bg-white border rounded-lg text-sm" value={opt.respuesta?.latitude} placeholder="Ingrese Latitud" onChange={(e) => updateLocalOption(opt.id, 'respuesta', {...opt.respuesta, latitude: e.target.value})} />
                                                        <input type="text" className="w-full p-2 bg-white border rounded-lg text-sm" value={opt.respuesta?.longitude} placeholder="Ingrese Longitud" onChange={(e) => updateLocalOption(opt.id, 'respuesta', {...opt.respuesta, longitude: e.target.value})}/>
                                                        <input type="text" className="w-full p-2 bg-white border rounded-lg text-sm" value={opt.respuesta?.name} placeholder="Ingrese Nombre" onChange={(e) => updateLocalOption(opt.id, 'respuesta', {...opt.respuesta, name: e.target.value})}/>
                                                        <input type="text" className="w-full p-2 bg-white border rounded-lg text-sm" value={opt.respuesta?.address} placeholder="Ingrese Dirección" onChange={(e) => updateLocalOption(opt.id, 'respuesta', {...opt.respuesta, address: e.target.value})}/>
                                                    </div>
                                                )}
                                            </div>
                                        )
                                        }
                                    </div>

                                </div>
                            </div>
                        </div>
                    ))

                    }


                </div>



                <div className="lg:flex w-[350px] h-[600px] bg-[#edd] rounded-[3em] border-[8px] border-slate-800 shadow-2xl overflow-hidden relative flex flex-col">
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-800 rounded-b-2xl x-20"></div>
                        <div className="bg-[#075e57] pt-8 pb-3 px-4 flex items-center gap-2 text-white shadow-md">
                            <div>
                                <p className="text-xs font-bold">Mi Chatbot</p>
                                <p className="text-[10px] opacity-80">En Linea</p>

                            </div>
                        </div>
                        <div className="flex-1 p-3 overflow-y-auto space-y-4">
                            <div className="max-w-[85%] bg-white p-3 rounded-2xl rounded-tl-none shadow-sm relative">
                                <p className="text-[13px] text-slate-800 whitespace-pre-wrap">{activeNode?.mensaje}</p>
                                <span className="text-[9px] text-slate-400 float-right mt-0">{new Date().getHours()}:{new Date().getMinutes()}</span>
                            </div>
                            <div className="space-y-2">
                                {activeNode?.opciones?.map((opt, idx) => (
                                    <div key={idx} className="bg-white border-indigo-100 text-indigo-600 text-center py-2 px-4 rounded-xl text-xs font-bold hover:bg-white/90">
                                        {opt.key}. {opt.text}
                                    </div>
                                ))}
                            </div>

                        </div>
                </div>

            </div>
            
        </>
    )
}

export default BotBuilder;