import { useEffect, useState } from 'react';

import axiosClient from "./../api/axiosClient"


function BotManager({onConfigure}){

    const [misBots, setMisBots] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [newBot, setNewBot] = useState({name: "", plataforma: "cloud", identifier: ""})

    useEffect(() => {
        fetchBots()
    }, [])

    async function fetchBots(){
        try {
            const res = await axiosClient.get(`/bots`);
            setMisBots(res.data);
        } catch (error) {
            
        }
    }

    const handleCreateBot = async (e) => {
        e.preventDefault();

        try {
            const res = await axiosClient.post(`/bots`, newBot);
            fetchBots();

            setIsModalOpen(false);
        } catch (error) {
            alert("Error al crear el bot")
        }
    }

    return (
        <>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Mis Flujos de Chatbot</h2>
                        <p>Gestiona tus chatbots</p>
                    </div>
                    <button className="w-full sm:w-auto bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 flex" onClick={() => setIsModalOpen(true)}>Crear Nuevo Bot</button>

                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {misBots.map((bot)=> (
                        <div key={bot.id} className="bg-white border border-slate-400 rounded-3xl p-6 hover:border-indigo-600 shadow-sm hover:shadow-md">
                            <div>
                                <h3 className="font-bold text-slate-800 text-lg mb-1">{bot.name}</h3>
                                <div className='p-3 bg-slate-50 rounded-2xl text-2xl'>
                                    {bot.plataforma === 'cloud'?'Whatsapp Cloud API':'Evolution API'}
                                    <hr />
                                    {bot.identifier}

                                </div>
                                <button className="w-full bg-slate-900 text-white px-5 py-3 rounded-lg text-sm font-semibold hover:bg-indigo-600 font-bold" onClick={() => onConfigure(bot.id)}>Configurar bot</button>
                            </div>

                        </div>

                    ))}


                </div>

            </div>
        {isModalOpen && (
            <div className='fixed inset-0 z-[100] flex items-center justify-center p-4'>
                <div className='absolute inset-0 bg-slate-900/60 backdrop-blur-xs' onClick={() =>setIsModalOpen(false)}></div>
                <div className='relative bg-white w-full max-w-md rounded p-8 shadow-2xl'>
                    <h2 className='text-2xl font-black text-slate-800 mb-2'>Nuevo Chatbot</h2>
                    <p>Configura tu Chatbot</p>
                    <form  onSubmit={handleCreateBot} className='space-y-6'>
                        <div>
                            <label htmlFor="">Nombre del Bot</label>
                            <input type="text" required className='w-full border-2 p-4 mt-1 bg-slate-50 border-transparent rounded-2xl' placeholder='Ej. Asistente Inmobiliario' onChange={(e) => setNewBot({...newBot, name: e.target.value})} />
                        </div>
                        <div>
                            <label htmlFor="">Identificador</label>
                            <input type="text" required className='w-full border-2 p-4 mt-1 bg-slate-50 border-transparent rounded-2xl' placeholder='PhoneNumerId o Instancia' onChange={(e) => setNewBot({...newBot, identifier: e.target.value})} />
                        </div>
                        <div>
                            <label htmlFor="">ACCESS_TOKEN WHATSAPP</label>
                            <input type="text" required className='w-full border-2 p-4 mt-1 bg-slate-50 border-transparent rounded-2xl' placeholder='Access_token' onChange={(e) => setNewBot({...newBot, acces_token: e.target.value})} />
                        </div>
                        <div>
                            <label htmlFor="">SECRET WEBHOOK VERIFY</label>
                            <input type="text" required className='w-full border-2 p-4 mt-1 bg-slate-50 border-transparent rounded-2xl' placeholder='Verify token' onChange={(e) => setNewBot({...newBot, webhook_verify_token: e.target.value})} />
                        </div>
                        <div>
                            <label htmlFor="">OPENAI APIKEY</label>
                            <input type="text" required className='w-full border-2 p-4 mt-1 bg-slate-50 border-transparent rounded-2xl' placeholder='OpenAI APi Key' onChange={(e) => setNewBot({...newBot, openai_api_key: e.target.value})} />
                        </div>
                        <div className='flex gap-3 pt-4'>
                            <button className='flex-1 px-6 py-4 rounded-2xl font-bold text-slate-400 hover:bg-slate-100'>Cancelar</button>
                            <button type='submit' className='flex-1 px-6 py-4 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700'>Crear Bot</button>
                        </div>
                    </form>
                </div>
            </div>
        )}

        </>
    )
}

export default BotManager;