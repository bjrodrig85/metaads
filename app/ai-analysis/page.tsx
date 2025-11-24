'use client';

import { useState, useEffect, useRef } from 'react';
import { Brain, CheckCircle, AlertCircle, Loader2, Download, ArrowLeft, Printer } from 'lucide-react';
import axios from 'axios';
import Link from 'next/link';

export default function AIAnalysisPage() {
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);
    const [analysis, setAnalysis] = useState<any | null>(null);
    const [analysisModel, setAnalysisModel] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [pausingAds, setPausingAds] = useState<Record<string, boolean>>({});
    const [provider, setProvider] = useState('openai');
    const analysisRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchCampaigns();
    }, []);

    const fetchCampaigns = async () => {
        try {
            const res = await fetch('/api/campaigns');
            const data = await res.json();
            if (Array.isArray(data)) {
                setCampaigns(data);
            } else {
                console.error("Failed to fetch campaigns:", data);
                setCampaigns([]);
            }
        } catch (e) {
            console.error(e);
            setCampaigns([]);
        } finally {
            setFetching(false);
        }
    };

    const toggleCampaign = (id: string) => {
        setSelectedCampaigns(prev =>
            prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
        );
    };

    const handleAnalyze = async () => {
        if (selectedCampaigns.length === 0) return;
        setLoading(true);
        setAnalysis(null);
        setAnalysisModel(null);

        try {
            const res = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ campaignIds: selectedCampaigns, provider }),
            });
            const data = await res.json();
            setAnalysis(data.analysis);
            setAnalysisModel(data.model);
        } catch (e) {
            console.error(e);
            setAnalysis({ general_summary: "Erro ao realizar análise. Verifique a chave da API." });
        } finally {
            setLoading(false);
        }
    };

    const handlePauseAd = async (adId: string) => {
        if (!confirm('Tem certeza que deseja PAUSAR este anúncio na Meta?')) return;

        setPausingAds(prev => ({ ...prev, [adId]: true }));
        try {
            await axios.post('/api/ads/pause', { adId });
            alert('Anúncio pausado com sucesso!');

            // Update local state to reflect change (optional: remove from list or mark as paused)
            setAnalysis((prev: any) => ({
                ...prev,
                creative_optimization: prev.creative_optimization.map((item: any) =>
                    item.ad_id === adId ? { ...item, action: 'PAUSADO', reason: 'Pausado pelo usuário via IA.' } : item
                )
            }));

        } catch (err) {
            console.error('Failed to pause ad', err);
            alert('Erro ao pausar anúncio. Verifique o console.');
        } finally {
            setPausingAds(prev => ({ ...prev, [adId]: false }));
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8 print:p-0 print:bg-white">
            <div className="max-w-4xl mx-auto print:max-w-none">
                <header className="mb-8 flex items-center justify-between print:hidden">
                    <div>
                        <Link href="/" className="inline-flex items-center gap-2 text-gray-500 hover:text-purple-600 mb-4 transition-colors font-medium">
                            <ArrowLeft className="w-4 h-4" />
                            Voltar para Dashboard
                        </Link>
                        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                            <Brain className="w-8 h-8 text-purple-600" />
                            Análise Inteligente (IA)
                        </h1>
                        <p className="text-gray-500 mt-2">Selecione as campanhas que deseja analisar e receba recomendações de otimização.</p>
                    </div>
                </header>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8 print:hidden">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">Selecione as Campanhas</h2>

                    {fetching ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-2">
                            {campaigns.map(campaign => (
                                <div
                                    key={campaign.id}
                                    onClick={() => toggleCampaign(campaign.id)}
                                    className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${selectedCampaigns.includes(campaign.id)
                                        ? 'bg-purple-50 border-purple-500 text-purple-700'
                                        : 'bg-white border-gray-200 hover:border-purple-300'
                                        }`}
                                >
                                    <span className="font-medium truncate">{campaign.name}</span>
                                    {selectedCampaigns.includes(campaign.id) && <CheckCircle className="w-5 h-5" />}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="mt-6 border-t border-gray-100 pt-6">
                        <label className="text-sm font-bold text-gray-700 mb-3 block">Escolha a Inteligência Artificial:</label>
                        <div className="flex items-center gap-4">
                            <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all flex-1 ${provider === 'openai' ? 'bg-purple-50 border-purple-500 ring-1 ring-purple-500' : 'bg-white border-gray-200 hover:border-purple-200'}`}>
                                <input
                                    type="radio"
                                    name="provider"
                                    value="openai"
                                    checked={provider === 'openai'}
                                    onChange={(e) => setProvider(e.target.value)}
                                    className="w-4 h-4 text-purple-600 focus:ring-purple-500"
                                />
                                <div>
                                    <div className="font-bold text-gray-800">OpenAI (GPT-4o)</div>
                                    <div className="text-xs text-gray-500">Padrão da indústria. Mais criativo.</div>
                                </div>
                            </label>

                            <label className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all flex-1 ${provider === 'gemini' ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : 'bg-white border-gray-200 hover:border-blue-200'}`}>
                                <input
                                    type="radio"
                                    name="provider"
                                    value="gemini"
                                    checked={provider === 'gemini'}
                                    onChange={(e) => setProvider(e.target.value)}
                                    className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                                />
                                <div>
                                    <div className="font-bold text-gray-800">Google (Gemini 3 Pro)</div>
                                    <div className="text-xs text-gray-500">Janela de contexto maior. Rápido.</div>
                                </div>
                            </label>
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                        <button
                            onClick={handleAnalyze}
                            disabled={loading || selectedCampaigns.length === 0}
                            className="bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Analisando...
                                </>
                            ) : (
                                <>
                                    <Brain className="w-5 h-5" />
                                    Gerar Análise com IA
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {analysis && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                        {/* Download Button */}
                        <div className="flex justify-end print:hidden">
                            <button
                                onClick={handlePrint}
                                className="bg-gray-800 text-white px-4 py-2 rounded-lg font-medium hover:bg-gray-900 flex items-center gap-2 transition-colors shadow-sm"
                            >
                                <Printer className="w-4 h-4" />
                                Salvar como PDF / Imprimir
                            </button>
                        </div>

                        <div ref={analysisRef} id="analysis-content" className="space-y-8 bg-gray-50 p-4 rounded-xl print:bg-white print:p-0 print:shadow-none print:border-none">
                            {/* General Summary */}
                            <div className="bg-white rounded-xl shadow-lg border border-purple-100 overflow-hidden">
                                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
                                    <div className="flex items-center gap-3 mb-2">
                                        <Brain className="w-6 h-6" />
                                        <h2 className="text-xl font-bold">Resumo Executivo (Máquina Soluções)</h2>
                                    </div>
                                    <p className="opacity-90 leading-relaxed">{analysis.general_summary}</p>
                                </div>

                                {/* Funnel Analysis (New) */}
                                {analysis.funnel_analysis && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-100 border-b border-gray-100">
                                        <div className="p-6">
                                            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Atração (Topo de Funil)</h3>
                                            <p className="text-gray-800 font-medium">{analysis.funnel_analysis.attraction_health}</p>
                                        </div>
                                        <div className="p-6">
                                            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Conversão (Fundo de Funil)</h3>
                                            <p className="text-gray-800 font-medium">{analysis.funnel_analysis.conversion_health}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Advanced Analysis (New 5 Points) */}
                                {analysis.advanced_analysis && (
                                    <div className="p-6 bg-gray-50/50 border-b border-gray-100">
                                        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                            <Brain className="w-5 h-5 text-purple-600" />
                                            Análise Profunda (360º)
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                                                <h4 className="text-xs font-bold text-purple-600 uppercase mb-2">Diagnóstico de Qualidade</h4>
                                                <p className="text-sm text-gray-700">{analysis.advanced_analysis.quality_diagnostics}</p>
                                            </div>
                                            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                                                <h4 className="text-xs font-bold text-blue-600 uppercase mb-2">Posicionamento (Ouro)</h4>
                                                <p className="text-sm text-gray-700">{analysis.advanced_analysis.placement_analysis}</p>
                                            </div>
                                            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                                                <h4 className="text-xs font-bold text-pink-600 uppercase mb-2">Funil de Vídeo (Retenção)</h4>
                                                <p className="text-sm text-gray-700">{analysis.advanced_analysis.video_funnel}</p>
                                            </div>
                                            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                                                <h4 className="text-xs font-bold text-green-600 uppercase mb-2">Demografia (Quem Compra)</h4>
                                                <p className="text-sm text-gray-700">{analysis.advanced_analysis.demographics}</p>
                                            </div>
                                            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 md:col-span-2">
                                                <h4 className="text-xs font-bold text-orange-600 uppercase mb-2">Benchmarking de Mercado</h4>
                                                <p className="text-sm text-gray-700">{analysis.advanced_analysis.benchmarks}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Strategic Pivot Alert */}
                                {analysis.strategic_pivot && (
                                    <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-r-xl shadow-sm animate-pulse m-4">
                                        <div className="flex items-start gap-3">
                                            <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-1" />
                                            <div>
                                                <h3 className="text-lg font-bold text-red-800 mb-1">PIVÔ ESTRATÉGICO NECESSÁRIO</h3>
                                                <p className="text-red-700 font-medium">{analysis.strategic_pivot}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Compliance Alert (New) */}
                                {analysis.compliance_alert && (
                                    <div className="bg-yellow-50 border-l-4 border-yellow-500 p-6 rounded-r-xl shadow-sm m-4">
                                        <div className="flex items-start gap-3">
                                            <AlertCircle className="w-6 h-6 text-yellow-600 shrink-0 mt-1" />
                                            <div>
                                                <h3 className="text-lg font-bold text-yellow-800 mb-1">ALERTA DE COMPLIANCE</h3>
                                                <p className="text-yellow-700 font-medium">{analysis.compliance_alert}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Creative Optimization */}
                                {(analysis.creative_optimization?.length > 0) && (
                                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden m-4">
                                        <div className="bg-gray-50 p-4 border-b border-gray-100">
                                            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                                <CheckCircle className="w-5 h-5 text-gray-600" />
                                                Otimização de Criativos
                                            </h3>
                                        </div>
                                        <div className="divide-y divide-gray-100">
                                            {analysis.creative_optimization.map((item: any, i: number) => (
                                                <div key={i} className={`p-6 flex items-center justify-between transition-colors ${item.action === 'PAUSAR IMEDIATAMENTE' ? 'bg-red-50/30 hover:bg-red-50/50' :
                                                    item.action === 'ESCALAR' ? 'bg-green-50/30 hover:bg-green-50/50' : 'hover:bg-gray-50'
                                                    }`}>
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                                            <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase ${item.action === 'PAUSAR IMEDIATAMENTE' ? 'bg-red-100 text-red-700' :
                                                                item.action === 'ESCALAR' ? 'bg-green-100 text-green-700' :
                                                                    'bg-gray-100 text-gray-700'
                                                                }`}>{item.action}</span>
                                                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider border border-gray-200 px-2 py-0.5 rounded">{item.campaign}</span>
                                                            {item.adset_name && (
                                                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider border border-gray-200 px-2 py-0.5 rounded flex items-center gap-1">
                                                                    <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                                                                    {item.adset_name}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <h4 className="font-bold text-gray-800">{item.ad_name}</h4>
                                                        <p className="text-sm text-gray-600 font-medium mt-1">{item.reason}</p>
                                                    </div>

                                                    {item.action === 'PAUSAR IMEDIATAMENTE' && (
                                                        <button
                                                            onClick={() => handlePauseAd(item.ad_id)}
                                                            disabled={pausingAds[item.ad_id] || item.action === 'PAUSADO'}
                                                            className={`text-xs px-3 py-1 rounded-full font-bold shadow-sm uppercase tracking-wider transition-all ml-4 print:hidden
                                                                ${item.action === 'PAUSADO'
                                                                    ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                                                                    : 'bg-white border border-red-200 text-red-600 hover:bg-red-600 hover:text-white'
                                                                }`}
                                                            data-html2canvas-ignore="true"
                                                        >
                                                            {pausingAds[item.ad_id] ? 'Pausando...' : (item.action === 'PAUSADO' ? 'Pausado' : 'Pausar')}
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Creative Suggestions (Updated Structure) */}
                                {analysis.creative_suggestions?.length > 0 && (
                                    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl shadow-sm border border-indigo-100 p-6 m-4">
                                        <h3 className="text-lg font-bold text-indigo-900 mb-4 flex items-center gap-2">
                                            <Brain className="w-5 h-5" />
                                            Sugestões de Novos Criativos (Máquina Soluções)
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {analysis.creative_suggestions.map((idea: any, i: number) => (
                                                <div key={i} className="bg-white p-5 rounded-xl shadow-sm border border-indigo-50 hover:shadow-md transition-all">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-2 py-1 rounded uppercase">{idea.format}</span>
                                                    </div>
                                                    <h4 className="font-bold text-gray-800 mb-2">"{idea.hook}"</h4>
                                                    <p className="text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-2 mt-2">
                                                        <span className="font-bold text-xs text-gray-400 uppercase block mb-1">Roteiro</span>
                                                        {idea.script_outline}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>      {/* Campaign Recommendations */}
                            <div className="grid grid-cols-1 gap-6">
                                {analysis.campaigns?.map((camp: any, i: number) => (
                                    <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
                                        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                                            <h3 className="font-bold text-gray-800 truncate pr-4">{camp.name}</h3>
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${camp.status === 'Bom' ? 'bg-green-100 text-green-700' :
                                                camp.status === 'Atenção' ? 'bg-yellow-100 text-yellow-700' :
                                                    'bg-red-100 text-red-700'
                                                }`}>
                                                {camp.status}
                                            </span>
                                        </div>
                                        <div className="p-6 space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <h4 className="text-xs font-bold text-green-600 uppercase mb-2">Pontos Fortes</h4>
                                                    <ul className="space-y-1">
                                                        {camp.good_points?.map((p: string, j: number) => (
                                                            <li key={j} className="text-sm text-gray-600 flex items-start gap-2">
                                                                <CheckCircle className="w-3 h-3 text-green-500 mt-1 shrink-0" />
                                                                {p}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                                <div>
                                                    <h4 className="text-xs font-bold text-red-600 uppercase mb-2">Pontos de Atenção</h4>
                                                    <ul className="space-y-1">
                                                        {camp.bad_points?.map((p: string, j: number) => (
                                                            <li key={j} className="text-sm text-gray-600 flex items-start gap-2">
                                                                <AlertCircle className="w-3 h-3 text-red-500 mt-1 shrink-0" />
                                                                {p}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </div>
                                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mt-4">
                                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-1">Recomendação</h4>
                                                <p className="text-gray-900 font-medium">{camp.recommendation}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Model Info Footer */}
                            <div className="text-center text-xs text-gray-400 mt-8 pb-8">
                                Análise gerada por IA ({analysisModel || 'Modelo Desconhecido'})
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div >
    );
}
