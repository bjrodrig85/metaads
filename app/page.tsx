import { getAccountInsights, getAdCreativesInsights, getCampaignsInsights, DateFilter } from '@/lib/meta';
import { DollarSign, MousePointer2, Eye, BarChart3, ShoppingCart, TrendingUp, CreditCard, LayoutDashboard, LogOut } from 'lucide-react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import DateRangePicker from '@/components/DateRangePicker';
import Sidebar from '@/components/Sidebar';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function Home(props: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const searchParams = await props.searchParams;
  let insights = null;
  let ads = [];
  let campaigns = [];
  let error = null;

  const preset = typeof searchParams.preset === 'string' ? searchParams.preset : 'maximum';
  const since = typeof searchParams.since === 'string' ? searchParams.since : undefined;
  const until = typeof searchParams.until === 'string' ? searchParams.until : undefined;

  console.log('Date Filter:', { preset, since, until }); // Debug log

  const filter: DateFilter = { preset, since, until };

  try {
    insights = await getAccountInsights(filter);
    const [adsData, campaignsData] = await Promise.all([
      getAdCreativesInsights(filter),
      getCampaignsInsights(filter)
    ]);
    ads = adsData;
    campaigns = campaignsData;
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

  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  let isAdmin = false;
  try {
    if (token) {
      const session = JSON.parse(token);
      isAdmin = session.role === 'admin';
    }
  } catch (e) { }

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <Sidebar isAdmin={isAdmin} />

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



          {/* Ads List by Objective (Active + Inactive) */}
          {(() => {
            // 1. Group Campaigns by Objective (Source of Truth for Totals)
            const campaignGroups = campaigns.reduce((acc: any, campaign: any) => {
              const objective = campaign.objective || 'OUTROS';
              if (!acc[objective]) acc[objective] = [];
              acc[objective].push(campaign);
              return acc;
            }, {});

            // 2. Group Ads by Objective (For Table Display)
            const adGroups = ads.reduce((acc: any, ad: any) => {
              const objective = ad.campaign?.objective || 'OUTROS';
              if (!acc[objective]) acc[objective] = [];
              acc[objective].push(ad);
              return acc;
            }, {});

            // 3. Get all unique objectives from both sources
            const allObjectives = Array.from(new Set([...Object.keys(campaignGroups), ...Object.keys(adGroups)]));

            return allObjectives.map((objective) => {
              const objectiveCampaigns = campaignGroups[objective] || [];
              const objectiveAds = adGroups[objective] || [];
              const isLeadObjective = objective === 'OUTCOME_LEADS';

              // --- CALCULATE TOTALS FROM CAMPAIGNS (Accurate) ---
              const totalSpend = objectiveCampaigns.reduce((sum: number, camp: any) => sum + parseFloat(camp.insights?.data?.[0]?.spend || '0'), 0);
              const totalImpressions = objectiveCampaigns.reduce((sum: number, camp: any) => sum + parseInt(camp.insights?.data?.[0]?.impressions || '0'), 0);
              const totalClicks = objectiveCampaigns.reduce((sum: number, camp: any) => sum + parseInt(camp.insights?.data?.[0]?.clicks || '0'), 0);

              // Averages (Weighted)
              const avgCPM = totalImpressions > 0 ? (totalSpend / totalImpressions) * 1000 : 0;
              const avgCPC = totalClicks > 0 ? (totalSpend / totalClicks) : 0;
              const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;

              // Sales Metrics (From Campaigns)
              const totalPurchases = objectiveCampaigns.reduce((sum: number, camp: any) => {
                const actions = camp.insights?.data?.[0]?.actions || [];
                const purchase = actions.find((a: any) => a.action_type === 'purchase');
                return sum + parseInt(purchase?.value || '0');
              }, 0);

              const totalConversionValue = objectiveCampaigns.reduce((sum: number, camp: any) => {
                const actionValues = camp.insights?.data?.[0]?.action_values || [];
                const value = actionValues.find((a: any) => a.action_type === 'purchase' || a.action_type === 'omni_purchase');
                return sum + parseFloat(value?.value || '0');
              }, 0);

              const totalROAS = totalSpend > 0 ? totalConversionValue / totalSpend : 0;

              // Lead Metrics (From Campaigns)
              const totalLeads = objectiveCampaigns.reduce((sum: number, camp: any) => {
                const actions = camp.insights?.data?.[0]?.actions || [];
                const leads = actions.find((a: any) => a.action_type === 'lead' || a.action_type === 'on_facebook_lead');
                return sum + parseInt(leads?.value || '0');
              }, 0);

              const costPerLead = totalLeads > 0 ? (totalSpend / totalLeads) : 0;


              // --- PREPARE ADS FOR TABLE ---
              // Sort: Active first, then by Spend (desc)
              const sortedAds = objectiveAds.sort((a: any, b: any) => {
                if (a.status === 'ACTIVE' && b.status !== 'ACTIVE') return -1;
                if (a.status !== 'ACTIVE' && b.status === 'ACTIVE') return 1;
                return parseFloat(b.insights?.data?.[0]?.spend || '0') - parseFloat(a.insights?.data?.[0]?.spend || '0');
              });


              const formatObjective = (obj: string) => {
                const map: Record<string, string> = {
                  'OUTCOME_SALES': 'Vendas',
                  'OUTCOME_LEADS': 'Cadastros',
                  'OUTCOME_TRAFFIC': 'Tráfego',
                  'OUTCOME_ENGAGEMENT': 'Engajamento',
                  'OUTCOME_AWARENESS': 'Reconhecimento',
                  'OUTCOME_APP_PROMOTION': 'Promoção de App',
                  'OUTROS': 'Outros'
                };
                return map[obj] || obj;
              };

              return (
                <div key={objective} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8">
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex items-center gap-2 mb-6">
                      <div className="w-3 h-3 rounded-full bg-blue-600"></div>
                      <h3 className="text-lg font-bold text-gray-800">
                        {formatObjective(objective)} <span className="text-gray-400 text-sm font-normal">({sortedAds.length} criativos listados)</span>
                      </h3>
                    </div>

                    {/* Objective Specific Cards (Source: Campaigns) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-2">
                      <MetricCard
                        title="Gasto Total"
                        value={`R$ ${totalSpend.toFixed(2)}`}
                        icon={<DollarSign className="h-4 w-4 text-blue-600" />}
                      />
                      <MetricCard
                        title="CPM Médio"
                        value={`R$ ${avgCPM.toFixed(2)}`}
                        icon={<CreditCard className="h-4 w-4 text-gray-600" />}
                      />
                      <MetricCard
                        title="CTR Médio"
                        value={`${avgCTR.toFixed(2)}%`}
                        icon={<MousePointer2 className="h-4 w-4 text-gray-600" />}
                      />
                      <MetricCard
                        title="CPC Médio"
                        value={`R$ ${avgCPC.toFixed(2)}`}
                        icon={<BarChart3 className="h-4 w-4 text-gray-600" />}
                      />

                      {isLeadObjective ? (
                        <>
                          <MetricCard
                            title="Total Cadastros"
                            value={totalLeads.toString()}
                            icon={<MousePointer2 className="h-4 w-4 text-purple-600" />}
                            highlight
                          />
                          <MetricCard
                            title="Custo/Cadastro"
                            value={`R$ ${costPerLead.toFixed(2)}`}
                            icon={<DollarSign className="h-4 w-4 text-orange-600" />}
                          />
                        </>
                      ) : (
                        <>
                          <MetricCard
                            title="Total Compras"
                            value={totalPurchases.toString()}
                            icon={<ShoppingCart className="h-4 w-4 text-green-600" />}
                            highlight
                          />
                          <MetricCard
                            title="Valor Conversão"
                            value={`R$ ${totalConversionValue.toFixed(2)}`}
                            icon={<DollarSign className="h-4 w-4 text-green-600" />}
                            highlight
                          />
                          <MetricCard
                            title="ROAS"
                            value={totalROAS.toFixed(2)}
                            icon={<TrendingUp className="h-4 w-4 text-purple-600" />}
                          />
                        </>
                      )}
                    </div>
                  </div>
                  <AdsTable ads={sortedAds} objective={objective} />
                </div>
              );
            });
          })()}
        </div>
      </main>
    </div>
  );
}

function AdsTable({ ads, objective }: { ads: any[], objective: string }) {
  if (ads.length === 0) {
    return <div className="p-8 text-center text-gray-500">Nenhum criativo encontrado nesta categoria.</div>;
  }

  const isLeadObjective = objective === 'OUTCOME_LEADS';

  // Helper to extract values
  const getActionValue = (actions: any[], type: string) => {
    const action = actions?.find((a: any) => a.action_type === type);
    return action ? action.value : '0';
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="px-6 py-4 font-semibold">Campanha</th>
            <th className="px-6 py-4 font-semibold">Conjunto</th>
            <th className="px-6 py-4 font-semibold">Criativo</th>
            <th className="px-6 py-4 font-semibold">Gasto</th>
            <th className="px-6 py-4 font-semibold">CPM</th>
            <th className="px-6 py-4 font-semibold">CTR</th>
            {isLeadObjective ? (
              <>
                <th className="px-6 py-4 font-semibold">Cadastros</th>
                <th className="px-6 py-4 font-semibold">Custo/Cadastro</th>
              </>
            ) : (
              <>
                <th className="px-6 py-4 font-semibold">Compras</th>
                <th className="px-6 py-4 font-semibold">Valor Conv.</th>
                <th className="px-6 py-4 font-semibold">Custo/Compra</th>
                <th className="px-6 py-4 font-semibold">ROAS</th>
              </>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {ads.map((ad: any) => {
            const insights = ad.insights?.data?.[0] || {};
            const purchases = getActionValue(insights.actions || [], 'purchase');
            const costPerPurchase = getActionValue(insights.cost_per_action_type || [], 'purchase');

            // Lead metrics
            const leads = parseInt(getActionValue(insights.actions || [], 'lead')) + parseInt(getActionValue(insights.actions || [], 'on_facebook_lead'));
            const costPerLead = (parseFloat(insights.spend || '0') / (leads || 1)).toFixed(2);

            const roasObj = insights.purchase_roas?.find((a: any) => a.action_type === 'purchase' || a.action_type === 'omni_purchase');
            const roas = roasObj ? roasObj.value : '0.00';

            const conversionValueObj = insights.action_values?.find((a: any) => a.action_type === 'purchase' || a.action_type === 'omni_purchase');
            const conversionValue = conversionValueObj ? conversionValueObj.value : '0.00';

            return (
              <tr key={ad.id} className={`transition-colors ${ad.status !== 'ACTIVE' ? 'bg-gray-50 opacity-60 grayscale' : 'hover:bg-blue-50/50'}`}>
                <td className="px-6 py-4 font-medium max-w-[200px] truncate" title={ad.campaign?.name}>
                  <div className="flex flex-col">
                    <span className="text-gray-800">{ad.campaign?.name || '-'}</span>
                    {ad.status !== 'ACTIVE' && <span className="text-[10px] uppercase font-bold text-gray-400 mt-1">Inativo</span>}
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-600 max-w-[200px] truncate" title={ad.adset?.name}>
                  {ad.adset?.name || '-'}
                </td>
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
                <td className="px-6 py-4 text-gray-600">{insights.ctr || '0'}%</td>

                {isLeadObjective ? (
                  <>
                    <td className="px-6 py-4 font-semibold text-gray-800">{leads}</td>
                    <td className="px-6 py-4 text-gray-600">R$ {leads > 0 ? costPerLead : '0.00'}</td>
                  </>
                ) : (
                  <>
                    <td className="px-6 py-4 font-semibold text-gray-800">{purchases}</td>
                    <td className="px-6 py-4 text-green-600 font-medium">R$ {parseFloat(conversionValue).toFixed(2)}</td>
                    <td className="px-6 py-4 text-gray-600">R$ {parseFloat(costPerPurchase).toFixed(2)}</td>
                    <td className="px-6 py-4 font-bold text-blue-600">{parseFloat(roas).toFixed(2)}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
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
