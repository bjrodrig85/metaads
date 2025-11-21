import { getAccountInsights, getAdCreativesInsights, DateFilter } from '@/lib/meta';
import { DollarSign, MousePointer2, Eye, BarChart3, ShoppingCart, TrendingUp, CreditCard, LayoutDashboard, LogOut } from 'lucide-react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import DateRangePicker from '@/components/DateRangePicker';

export default async function Home(props: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const searchParams = await props.searchParams;
  let insights = null;
  let ads = [];
  let error = null;

  const preset = typeof searchParams.preset === 'string' ? searchParams.preset : 'maximum';
  const since = typeof searchParams.since === 'string' ? searchParams.since : undefined;
  const until = typeof searchParams.until === 'string' ? searchParams.until : undefined;

  console.log('Date Filter:', { preset, since, until }); // Debug log

  const filter: DateFilter = { preset, since, until };

  try {
    insights = await getAccountInsights(filter);
    ads = await getAdCreativesInsights(filter);
  } catch (e) {
    error = "Falha ao carregar dados. Verifique suas credenciais.";
    console.error(e);
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-8">
        <div className="text-red-500 text-xl font-bold">{error}</div>
      </main>
    );
  }

  // Helper to extract values
  const getActionValue = (actions: any[], type: string) => {
    const action = actions?.find((a: any) => a.action_type === type);
    return action ? action.value : '0';
  };

  const purchases = getActionValue(insights?.actions || [], 'purchase');
  const costPerPurchase = getActionValue(insights?.cost_per_action_type || [], 'purchase');
  const purchaseValue = getActionValue(insights?.action_values || [], 'purchase') || getActionValue(insights?.action_values || [], 'omni_purchase');

  const roasObj = insights?.purchase_roas?.find((a: any) => a.action_type === 'purchase' || a.action_type === 'omni_purchase');
  const roasValue = roasObj ? roasObj.value : '0.00';

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-xl hidden md:flex flex-col z-10">
        <div className="p-6 border-b">
          <h1 className="text-2xl font-bold text-blue-600">Clínica Lucrativa</h1>
          <p className="text-xs text-gray-500 mt-1">Performance Dashboard</p>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <a href="#" className="flex items-center gap-3 px-4 py-3 text-blue-600 bg-blue-50 rounded-lg font-medium">
            <LayoutDashboard className="w-5 h-5" />
            Visão Geral
          </a>
        </nav>
        <div className="p-4 border-t">
          <form action={async () => {
            'use server';
            const cookieStore = await cookies();
            cookieStore.delete('auth_token');
            redirect('/login');
          }}>
            <button type="submit" className="flex items-center gap-3 px-4 py-2 text-gray-600 hover:text-red-600 transition-colors w-full">
              <LogOut className="w-5 h-5" />
              Sair
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <header className="mb-8 flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-800">Dashboard</h2>
              <p className="text-gray-500 mt-1">Acompanhe os resultados das suas campanhas em tempo real.</p>
            </div>
            <DateRangePicker />
          </header>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <MetricCard
              title="Gasto Total"
              value={`R$ ${insights?.spend || '0.00'}`}
              icon={<DollarSign className="h-5 w-5 text-blue-600" />}
              trend="Investimento"
            />
            <MetricCard
              title="Valor de Conversão"
              value={`R$ ${parseFloat(purchaseValue).toFixed(2)}`}
              icon={<DollarSign className="h-5 w-5 text-green-600" />}
              trend="Receita"
              highlight
            />
            <MetricCard
              title="ROAS"
              value={parseFloat(roasValue).toFixed(2)}
              icon={<TrendingUp className="h-5 w-5 text-purple-600" />}
              trend="Retorno"
            />
            <MetricCard
              title="Compras"
              value={purchases}
              icon={<ShoppingCart className="h-5 w-5 text-orange-600" />}
              trend="Conversões"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <MetricCard
              title="Custo por Compra"
              value={`R$ ${parseFloat(costPerPurchase).toFixed(2)}`}
              icon={<DollarSign className="h-5 w-5 text-red-500" />}
            />
            <MetricCard
              title="CPM"
              value={`R$ ${insights?.cpm || '0.00'}`}
              icon={<CreditCard className="h-5 w-5 text-gray-600" />}
            />
            <MetricCard
              title="CTR"
              value={`${insights?.ctr || '0'}%`}
              icon={<BarChart3 className="h-5 w-5 text-gray-600" />}
            />
            <MetricCard
              title="Cliques"
              value={insights?.clicks || '0'}
              icon={<MousePointer2 className="h-5 w-5 text-gray-600" />}
            />
          </div>

          {/* Ad Creatives List */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">Desempenho dos Criativos</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Criativo</th>
                    <th className="px-6 py-4 font-semibold">Gasto</th>
                    <th className="px-6 py-4 font-semibold">CPM</th>
                    <th className="px-6 py-4 font-semibold">CPC</th>
                    <th className="px-6 py-4 font-semibold">CTR</th>
                    <th className="px-6 py-4 font-semibold">Compras</th>
                    <th className="px-6 py-4 font-semibold">Custo/Compra</th>
                    <th className="px-6 py-4 font-semibold">ROAS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ads.map((ad: any) => {
                    const insights = ad.insights?.data?.[0] || {};
                    const purchases = getActionValue(insights.actions || [], 'purchase');
                    const costPerPurchase = getActionValue(insights.cost_per_action_type || [], 'purchase');
                    const roasObj = insights.purchase_roas?.find((a: any) => a.action_type === 'purchase' || a.action_type === 'omni_purchase');
                    const roas = roasObj ? roasObj.value : '0.00';

                    return (
                      <tr key={ad.id} className="hover:bg-blue-50/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-900">
                          <div className="flex items-center justify-center">
                            {ad.creative?.thumbnail_url ? (
                              <img src={ad.creative.thumbnail_url} alt="" className="w-24 h-24 rounded-lg object-cover shadow-sm hover:scale-105 transition-transform" />
                            ) : (
                              <div className="w-24 h-24 rounded-lg bg-gray-200 flex items-center justify-center text-gray-400 text-xs">Sem img</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">R$ {insights.spend || '0.00'}</td>
                        <td className="px-6 py-4 text-gray-600">R$ {insights.cpm || '0.00'}</td>
                        <td className="px-6 py-4 text-gray-600">R$ {insights.cpc || '0.00'}</td>
                        <td className="px-6 py-4 text-gray-600">{insights.ctr || '0'}%</td>
                        <td className="px-6 py-4 font-semibold text-gray-800">{purchases}</td>
                        <td className="px-6 py-4 text-gray-600">R$ {parseFloat(costPerPurchase).toFixed(2)}</td>
                        <td className="px-6 py-4 font-bold text-blue-600">{parseFloat(roas).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function MetricCard({ title, value, icon, trend, highlight }: { title: string, value: string, icon: React.ReactNode, trend?: string, highlight?: boolean }) {
  return (
    <div className={`bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow ${highlight ? 'ring-2 ring-blue-100' : ''}`}>
      <div className="flex items-center justify-between mb-4">
        <div className={`p-2 rounded-lg ${highlight ? 'bg-blue-50' : 'bg-gray-50'}`}>
          {icon}
        </div>
        {trend && <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">{trend}</span>}
      </div>
      <div>
        <h3 className="text-sm font-medium text-gray-500 mb-1">{title}</h3>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
      </div>
    </div>
  );
}
