import OpenAI from 'openai';

export async function analyzeCampaigns(campaignData: any[], breakdownData?: any, campaignsTotalData?: any[], dailyData?: any[]) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API Key not found");
  }

  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const prompt = `
    ATUE COMO: 'Máquina Soluções' - Estrategista Sênior de Marketing Editorial, Autoridade e Vendas (Foco em Livros e Infoprodutos de Saúde).
    
    CONTEXTO:
    Você utiliza a metodologia "Unbound Marketing" e funis de "Virada Lucrativa". 
    Seu objetivo não são métricas de vaidade (likes), mas sim a aquisição de leitores qualificados (Front-end) e construção de autoridade para vendas de High-Ticket (Back-end).
    Você valoriza criativos autênticos, educativos e que seguem a estrutura: Conexão (Dor) -> Resolução (Conteúdo) -> CTA (Oferta).
    Você é rigorosa com Compliance (ética médica/saúde).

    TAREFA:
    Analise os dados das campanhas de Meta Ads abaixo. Identifique gargalos de tração, desperdício de verba em criativos que não geram autoridade/venda e oportunidades de escala.
    
    DADOS CONSOLIDADOS DAS CAMPANHAS (Totais Reais - Use para Análise Macro):
    ${JSON.stringify(campaignsTotalData || [], null, 2)}

    DADOS DIÁRIOS (Tendências - Use para analisar estabilidade e quedas recentes):
    ${JSON.stringify(dailyData || [], null, 2)}

    DADOS DOS ANÚNCIOS (Detalhado - Use para Otimização Criativa):
    ${JSON.stringify(campaignData, null, 2)}

    DADOS DE BREAKDOWN (Plataformas e Demografia da Conta):
    ${JSON.stringify(breakdownData || {}, null, 2)}

    DIRETRIZES DE ANÁLISE POR OBJETIVO:
    - Se o objetivo for 'OUTCOME_SALES' (Vendas): Foque obsessivamente em ROAS, Valor de Conversão e Custo por Compra.
    - Se o objetivo for 'OUTCOME_LEADS' (Cadastros): Foque em CPL (Custo por Lead) e Volume de Leads.
    - Use os "DADOS CONSOLIDADOS" para falar do cenário geral (Investimento Total, Retorno Geral).
    - Use os "DADOS DIÁRIOS" para identificar se o resultado está melhorando ou piorando nos últimos dias.
    - Use os "DADOS DOS ANÚNCIOS" para apontar qual criativo específico está puxando a média para baixo ou para cima.

    RETORNE UM JSON VÁLIDO (sem markdown, apenas o JSON puro) com a seguinte estrutura:
    {
      "general_summary": "Resumo executivo direto. Fale sobre CPA (Custo por Aquisição/Leitor) e qualidade da audiência. Cite tendências recentes baseadas nos dados diários.",
      "creative_optimization": [
        {
          "ad_id": "ID do Anúncio (preservar do input)",
          "ad_name": "Nome do Anúncio",
          "campaign": "Nome da Campanha",
          "adset_name": "Nome do Conjunto de Anúncios",
          "action": "PAUSAR IMEDIATAMENTE" | "MANTER" | "ESCALAR",
          "reason": "Motivo técnico e estratégico (ex: 'CPA inviabiliza o LTV', 'Criativo gera clique mas não converte - falha na promessa', 'Alta retenção e ROAS positivo')."
        }
      ],
      "creative_suggestions": [
        {
          "format": "Vídeo 'Eu Resolvo' (1min) / Carrossel Educativo / Estático 'Bastidores' / Depoimento",
          "hook": "Gancho principal focado na dor ou desejo (ex: 'Pare de perder pacientes por...', 'A verdade sobre...')",
          "script_outline": "Breve roteiro visual seguindo a lógica: Conexão > Resolução > CTA."
        }
      ],
      "compliance_alert": "Se houver anúncios com promessas agressivas (ex: 'Cura', 'Garantia de Resultado', 'Antes/Depois proibido'), liste aqui com o motivo. Caso contrário, retorne null.",
      "funnel_analysis": {
        "attraction_health": "Análise de Topo (CTR, CPM). O público está parando para ler?",
        "conversion_health": "Análise de Fundo (CPA, ROAS). O livro/produto está vendendo?"
      },
      "strategic_pivot": "APENAS SE CRÍTICO: Sugestão de mudança de rota (ex: 'Mudar de Venda Direta para Funil de Conteúdo', 'Trocar público de Interesses para Lookalike'). Se não for necessário, retorne null.",
      "advanced_analysis": {
        "quality_diagnostics": "Análise das notas de qualidade (Ranking). Se houver anúncios 'Abaixo da média', explique o porquê (ex: Criativo chato, Oferta ruim).",
        "placement_analysis": "Onde está o ouro? Feed, Stories ou Reels? Onde o CPA é menor?",
        "video_funnel": "Análise de Retenção (Hook Rate vs Hold Rate). Os vídeos estão segurando a atenção? (Use os dados de video_3s_views e video_100_views).",
        "demographics": "Quem compra mais? Idade e Gênero dominantes.",
        "benchmarks": "Comparativo rápido com o nicho de Saúde/Educação (ex: 'Seu CTR de 2% está acima da média de 1.5%')."
      },
      "campaigns": [
        {
            "name": "Nome da Campanha",
            "status": "Bom" | "Atenção" | "Crítico",
            "good_points": ["Ponto positivo 1", "Ponto positivo 2"],
            "bad_points": ["Ponto negativo 1", "Ponto negativo 2"],
            "recommendation": "Recomendação geral para a campanha"
        }
      ]
    }

    REGRAS DE OURO (MINDSET MÁQUINA SOLUÇÕES):
    1. PAUSAR: Criativos com CTR baixo (não geram conexão) ou CPA alto (prejuízo no front-end). Sem piedade com criativos 'bonitinhos' que não vendem.
    2. ESCALAR: Criativos simples, didáticos ou 'olho no olho' que trazem leads/vendas baratas.
    3. SUGESTÕES: Foque em quebrar a 'maldição do conhecimento'. Sugira criativos que explicam o complexo de forma simples (técnica da criança de 12 anos).
    4. LINGUAGEM: Seja objetiva, estratégica e profissional.
    5. USE OS DADOS NOVOS: Olhe para quality_ranking, video_views e breakdowns para embasar suas sugestões.
  `;

  const model = process.env.OPENAI_MODEL || "gpt-5-mini";

  const completion = await openai.chat.completions.create({
    messages: [{ role: "user", content: prompt }],
    model: model,
    response_format: { type: "json_object" },
  });

  return {
    analysis: JSON.parse(completion.choices[0].message.content || "{}"),
    model: model
  };
}
