import axios from 'axios'
import { useEffect, useState } from 'react';


function BotManager({onConfigure}){

    const [misBots, setMisBots] = useState([]);

    useEffect(() => {
        fetchBots()
    }, [])

    async function fetchBots(){
        try {
            const res = await axios.get(`http://127.0.0.1:3000/api/bots`);
            setMisBots(res.data);
        } catch (error) {
            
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
                    <button className="w-full sm:w-auto bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 flex">Crear Nuevo Bot</button>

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
        </>
    )
}

export default BotManager;