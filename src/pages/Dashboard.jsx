import { useState } from "react";
import BotManager from "./BotManager";
import BotBuilder from "./BotBuilder";
import BotBuilder2 from "./BotBuilder2";

function Dashboard(){

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('mis-bots');

    const [selectedBotId, setSelectedbotId] = useState(null)

    function handleConfigureBot(BotId){
        setSelectedbotId(BotId);
        setActiveTab('crear-bot');
    }

    function renderContent(){
        switch (activeTab) {
            case 'dashboard':
                return (<div>Mi Dashboard</div>)
            case 'mis-bots':
                return (<BotManager onConfigure={handleConfigureBot}></BotManager>)
            case 'crear-bot':
                return (<BotBuilder botId={selectedBotId}></BotBuilder>)
        
            default:
                break;
        }
    }

    return (
        <>
        <div className="flex h-screen bg-gray-50 font-sans">
            <div className={`fixed inset-0 z-40 md:hidden transition-opacity ${isSidebarOpen?"opacity-100":"opacity-0 pointer-events-none"}`}>
                <div className="absolute inset-0 bg-gray-600 opacity-75" onClick={() => setIsSidebarOpen(false)}></div>
            </div>
            <aside className={`fixed inset-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform md:relative md:translate-x-0 ${isSidebarOpen?'translate-x-0':'-translate-x-full'}`}>
                <div className="p-6 text-xl text-indigo-400">Mi Empresa</div>
                <nav>
                    <button className="w-full flex items-center p-3 space-x-3 rounded-xl text-slate-400 hover:bg-slate-800" onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false)}}>INICIO</button>
                    <button className="w-full flex items-center p-3 space-x-3 rounded-xl text-slate-400 hover:bg-slate-800" onClick={() => { setActiveTab('mis-bots'); setIsSidebarOpen(false)}}>ChatBots</button>
                </nav>
            </aside>
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <header className="flex flex-center justify-between h-16 bg-white border-b px-6">
                    <button className="md:hidden p-2 rounded-md hoverbg-gray-100" onClick={() => setIsSidebarOpen(true)}> <span className="text-4xl">☰</span> </button>
                    <div className="flex items-center gap-4 ml-auto">
                        <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 sm:block">Crear Nuevo Bot</button>
                        <div className="h-8 w-8 rounded-full bg-slate-300"></div>
                    </div>
                </header>
                <main className="flex-1 overflow-y-auto p4 md:p-8">
                    { renderContent() }
                </main>
            </div>
        </div>
        </>
    )

}

export default Dashboard;