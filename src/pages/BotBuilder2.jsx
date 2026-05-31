import React, { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import {
  ReactFlow,
  Background,
  Controls,
  applyNodeChanges,
  applyEdgeChanges,
  Handle,
  Position
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

// ==========================================
// 1. COMPONENTE DE NODO PERSONALIZADO (Estilo Typebot/Drawflow)
// ==========================================
const CustomBotNode = ({ data }) => {
  const isSelected = data.activeNodeId === data.id;

  return (
    <div 
      onClick={() => data.onSelectNode(data.id)}
      className={`p-4 rounded-2xl shadow-xl border-2 min-w-[280px] bg-white transition-all ${
        isSelected ? "border-indigo-600 ring-4 ring-indigo-100" : "border-slate-200 hover:border-indigo-300"
      }`}
    >
      {/* Conector de Entrada Global al Nodo */}
      <Handle type="target" position={Position.Left} className="w-3 h-3 bg-indigo-500" />
      
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-100">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Flujo</span>
        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-mono">
          {data.node_key}
        </span>
      </div>

      <div className="text-sm font-semibold text-slate-800 mb-3 truncate">
        {data.mensaje || <span className="text-slate-400 italic">Sin mensaje...</span>}
      </div>

      {/* Renderizado de las Opciones dentro del Nodo */}
      <div className="space-y-1.5 relative">
        {data.opciones?.map((opt) => (
          <div 
            key={opt.id} 
            className="group relative flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg p-2 text-xs text-slate-600"
          >
            <span className="font-bold text-indigo-600 mr-1">{opt.key}.</span>
            <span className="truncate flex-1 text-left">{opt.text}</span>
            
            {/* Conector de Salida Único por cada Opción */}
            <Handle
              type="source"
              position={Position.Right}
              id={`option-${opt.id}`}
              className="w-2.5 h-2.5 bg-indigo-400 hover:bg-indigo-600 right-[-12px]"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 2. COMPONENTE PRINCIPAL: BOT BUILDER
// ==========================================
function BotBuilder2({ botId }) {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [activeNodeId, setActivoNodeId] = useState(null);
  const [botPrompt, setBotPrompt] = useState("");

  // Definir los tipos de nodo personalizados dentro de useMemo para evitar re-renders
  const nodeTypes = useMemo(() => ({ chatbotNode: CustomBotNode }), []);

  useEffect(() => {
    if (botId) {
      obtenerNodos();
      obtenerConfiguracionBot();
    } else {
      console.log("No se recibió un BotId Válido");
    }
  }, [botId]);

  // Transformar datos del Backend a formato requerido por React Flow
  const mapearFlujo = (nodosBackend) => {
    const nuevosNodes = [];
    const nuevosEdges = [];

    nodosBackend.forEach((node, index) => {
      // Si tu BD no guarda x e y, calculamos un layout básico escalonado tipo Typebot
      const posX = node.x ?? index * 340 + 50;
      const posY = node.y ?? 150;

      nuevosNodes.push({
        id: String(node.id),
        type: "chatbotNode",
        position: { x: posX, y: posY },
        data: {
          ...node,
          activeNodeId: activeNodeId,
          onSelectNode: (id) => setActivoNodeId(Number(id)),
        },
      });

      // Crear las conexiones (Edges) basadas en next_node_id de cada opción
      node.opciones?.forEach((opt) => {
        if (opt.next_node_id) {
          nuevosEdges.push({
            id: `edge-opt-${opt.id}`,
            source: String(node.id),
            sourceHandle: `option-${opt.id}`, // Conecta desde la opción específica
            target: String(opt.next_node_id),
            animated: true,
            style: { stroke: '#6366f1', strokeWidth: 2 },
          });
        }
      });
    });

    setNodes(nuevosNodes);
    setEdges(nuevosEdges);
  };

  // Escuchar cambios de selección de nodo para actualizar el estado visual de React Flow
  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: { ...n.data, activeNodeId: activeNodeId },
      }))
    );
  }, [activeNodeId]);

  async function obtenerNodos() {
    const res = await axios.get(`http://127.0.0.1:3000/api/chatbot/nodes?botId=${botId}`);
    if (res.data.length > 0) {
      if (!activeNodeId) setActivoNodeId(res.data[0].id);
      mapearFlujo(res.data);
    }
  }

  async function obtenerConfiguracionBot() {
    const res = await axios.get(`http://127.0.0.1:3000/api/bots/${botId}`);
    setBotPrompt(res.data.prompt || "");
  }

  // Manejadores de eventos de React Flow para permitir arrastrar nodos en el canvas
  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const activeNode = nodes.find((n) => Number(n.id) === activeNodeId)?.data;

  // Actualizadores Locales de Estado
  const updateLocalNode = (field, value) => {
    setNodes((nds) =>
      nds.map((n) =>
        Number(n.id) === activeNodeId
          ? { ...n, data: { ...n.data, [field]: value } }
          : n
      )
    );
  };

  const updateLocalOption = (optId, field, value) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (Number(n.id) === activeNodeId) {
          const nuevasOpciones = n.data.opciones.map((o) =>
            o.id === optId ? { ...o, [field]: value } : o
          );
          return { ...n, data: { ...n.data, opciones: nuevasOpciones } };
        }
        return n;
      })
    );
  };

  const changeOptionType = (optId, type) => {
    setNodes((nds) =>
      nds.map((n) => {
        const nuevasOpciones = n.data.opciones.map((o) => {
          if (o.id === optId) {
            if (type === "submenu") {
              return { ...o, next_node_id: nodes[0]?.id || null, respuesta: null };
            }
            return { ...o, next_node_id: null, respuesta: { type, body: "", url: "" } };
          }
          return o;
        });
        return { ...n, data: { ...n.data, opciones: nuevasOpciones } };
      })
    );
  };

  const handleSaveChanges = async () => {
    try {
      await axios.put(`http://127.0.0.1:3000/api/bots/${botId}`, { prompt: botPrompt });
      await axios.put(`http://127.0.0.1:3000/api/chatbot/nodes/${activeNode?.id}`, {
        mensaje: activeNode?.mensaje,
      });

      const optionPromise = activeNode.opciones.map((opt) => {
        if (opt.id && typeof opt.id === "number") {
          return axios.put(`http://127.0.0.1:3000/api/chatbot/options/${opt.id}`, opt);
        } else {
          return axios.post(`http://127.0.0.1:3000/api/chatbot/options`, opt);
        }
      });

      await Promise.all(optionPromise);
      obtenerNodos();
      alert("Cambios Guardados con éxito");
    } catch (error) {
      alert("Error al guardar los cambios");
    }
  };

  const hanldeCreateNewNode = async () => {
    const newNodeNombre = prompt("Ingrese el nombre del nuevo menú (reclamo, horarios)");
    if (!newNodeNombre) return;

    const nodeId = newNodeNombre.toLowerCase().trim().replace(/\s+/g, "_");
    if (nodes.find((n) => n.data.node_key === nodeId)) {
      return alert("Ya existe un nodo con ese nombre");
    }

    const newNodeData = {
      node_key: nodeId,
      mensaje: "Escribe aquí el mensaje de este nuevo nodo",
      tipo_mensaje: "text",
      botId: botId,
    };

    try {
      const res = await axios.post(`http://127.0.0.1:3000/api/chatbot/nodes`, newNodeData);
      obtenerNodos(); // Refrescar todo el flujo desde la BD
      setActivoNodeId(res.data.id);
      alert("Nodo " + nodeId + " Creado");
    } catch (error) {
      alert("Error al crear el nodo en la BD");
    }
  };

  const handleAddOption = () => {
    const newOption = {
      key: "X",
      text: "Nueva Opción",
      chatbotNodeId: activeNodeId,
      next_node_id: null,
      respuesta: { type: "text", body: "Mensaje de respuesta" },
    };

    setNodes((nds) =>
      nds.map((n) =>
        Number(n.id) === activeNodeId
          ? { ...n, data: { ...n.data, opciones: [...(n.data.opciones || []), newOption] } }
          : n
      )
    );
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 font-sans">
      
      {/* LIENZO DINÁMICO CENTRAL (Estilo Drawflow / Typebot) */}
      <div className="flex-1 h-full relative border-r border-slate-200">
        <div className="absolute top-4 left-4 z-10 flex gap-2">
          <button 
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-lg"
            onClick={hanldeCreateNewNode}
          >
            + Nuevo Nodo
          </button>
          <button 
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl shadow-lg"
            onClick={handleSaveChanges}
          >
            💾 Guardar Cambios
          </button>
        </div>

        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background color="#cbd5e1" gap={16} size={1} />
          <Controls />
        </ReactFlow>
      </div>

      {/* INSPECTOR / CONFIGURADOR LATERAL DERECHO */}
      <div className="w-[450px] h-full bg-white flex flex-col border-l border-slate-200 shadow-2xl z-20 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {activeNode ? (
          <>
            <div>
              <h2 className="text-xl font-black text-slate-800">Configuración del Nodo</h2>
              <p className="text-xs text-slate-400 font-mono mt-1">ID KEY: {activeNode.node_key}</p>
            </div>

            {/* Mensaje de Bienvenida */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Mensaje del Nodo</label>
              <textarea
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 text-sm"
                rows={3}
                value={activeNode.mensaje || ""}
                onChange={(e) => updateLocalNode("mensaje", e.target.value)}
              />
            </div>

            {/* System Prompt */}
            <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 space-y-2">
              <label className="text-xs font-bold text-indigo-700 uppercase">Personalidad de la IA (Prompt)</label>
              <textarea
                className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 text-sm"
                rows={2}
                value={botPrompt}
                onChange={(e) => setBotPrompt(e.target.value)}
              />
            </div>

            {/* Listado y edición de Opciones del Menú */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-700 uppercase">Opciones de Respuesta</h3>
                <button
                  className="bg-indigo-100 text-indigo-600 font-bold px-3 py-1 rounded-full text-xs hover:bg-indigo-200"
                  onClick={handleAddOption}
                >
                  + Añadir Opción
                </button>
              </div>

              {activeNode.opciones?.map((opt) => (
                <div key={opt.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={opt.key}
                      placeholder="N°"
                      className="w-12 bg-white border border-slate-200 rounded-lg p-2 text-center font-bold text-indigo-600 text-xs"
                      onChange={(e) => updateLocalOption(opt.id, "key", e.target.value)}
                    />
                    <input
                      type="text"
                      value={opt.text}
                      placeholder="Texto de la opción"
                      className="flex-1 bg-white border border-slate-200 rounded-lg p-2 text-xs font-semibold text-slate-700"
                      onChange={(e) => updateLocalOption(opt.id, "text", e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-2 pt-2 border-t border-slate-200/60">
                    <select
                      value={opt.next_node_id ? "submenu" : opt.respuesta?.type}
                      className="p-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-600 font-medium"
                      onChange={(e) => changeOptionType(opt.id, e.target.value)}
                    >
                      <option value="text">Enviar Texto</option>
                      <option value="image">Enviar Imagen</option>
                      <option value="location">Enviar Ubicación</option>
                      <option value="document">Enviar Documento</option>
                      <option value="submenu">Ir a Otro Nodo (Submenú)</option>
                    </select>

                    {opt.next_node_id ? (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Redirecciona a:</label>
                        <select
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                          value={opt.next_node_id}
                          onChange={(e) => updateLocalOption(opt.id, "next_node_id", Number(e.target.value))}
                        >
                          {nodes.map((n) => (
                            <option key={n.id} value={n.id}>
                              {n.data.node_key}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {opt.respuesta?.type === "text" && (
                          <input
                            type="text"
                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                            value={opt.respuesta?.body || ""}
                            onChange={(e) =>
                              updateLocalOption(opt.id, "respuesta", {
                                ...opt.respuesta,
                                body: e.target.value,
                              })
                            }
                            placeholder="Texto de respuesta automática"
                          />
                        )}
                        {/* Aquí puedes reincorporar tus inputs de imágenes y localización manteniendo la misma lógica */}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center text-slate-400 py-12 text-sm italic">
            Selecciona un nodo del lienzo para editarlo.
          </div>
        )}

        {/* INTERFAZ PREVIA SIMULADOR DE TELÉFONO */}
        <div className="pt-6 border-t border-slate-200 flex justify-center">
          <div className="w-[310px] h-[480px] bg-[#edd] rounded-[2.5em] border-[6px] border-slate-800 shadow-xl overflow-hidden relative flex flex-col">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-4 bg-slate-800 rounded-b-xl z-30"></div>
            <div className="bg-[#075e57] pt-6 pb-2 px-3 flex items-center text-white shadow-sm">
              <div>
                <p className="text-[11px] font-bold">Mi Chatbot</p>
                <p className="text-[9px] opacity-80">En Línea</p>
              </div>
            </div>
            <div className="flex-1 p-3 overflow-y-auto space-y-3 bg-[#e5ddd5]">
              <div className="max-w-[85%] bg-white p-2.5 rounded-xl rounded-tl-none shadow-sm text-xs text-slate-800 whitespace-pre-wrap">
                {activeNode?.mensaje || "..."}
              </div>
              <div className="space-y-1">
                {activeNode?.opciones?.map((opt, idx) => (
                  <div key={idx} className="bg-white border text-indigo-600 text-center py-1.5 px-3 rounded-lg text-[11px] font-bold shadow-sm">
                    {opt.key}. {opt.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default BotBuilder2;