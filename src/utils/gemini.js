/**
 * Utilitário de Integração com a API do Gemini
 * Realiza chamadas seguras via cliente web para análise de documentos de seguros
 */

// Função auxiliar para converter arquivo em Base64
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      // Extrair apenas os dados codificados em base64, removendo o cabeçalho data:*/*;base64,
      const base64String = reader.result.split(',')[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
}

/**
 * Envia o arquivo de cotação para o Gemini extrair informações estruturadas
 * @param {string} base64Data Dados do arquivo em base64
 * @param {string} mimeType Tipo MIME do arquivo (ex: application/pdf, image/jpeg)
 * @param {string} apiKey Chave de API do Gemini
 */
export async function parseQuoteWithGemini(base64Data, mimeType, apiKey) {
  if (!apiKey) {
    throw new Error("Chave de API do Gemini não configurada nas configurações.");
  }

  // Se for PDF, o mimeType deve ser application/pdf
  // O Gemini 1.5 Flash suporta PDFs e imagens diretamente
  const model = "gemini-1.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const prompt = `Você é um analista de seguros sênior. Analise este documento de cotação de seguro em anexo.
Extraia as informações estruturadas e organize-as estritamente no esquema JSON abaixo.
Não inclua explicações ou blocos de código markdown adicionais fora do JSON.

Instruções para extração:
1. "insurerName": Nome correto da Seguradora (ex: Porto Seguro, Tokio Marine, Allianz, Bradesco, Azul, Mapfre, HDI, etc.).
2. "clientName": Nome do segurado/cliente caso esteja no documento.
3. "proposalNumber": Número da proposta, cálculo ou cotação.
4. "branch": Ramo do seguro (identifique se é: Automóvel, Residencial, Empresarial, Condomínio, Frotas, Vida, etc.).
5. "totalPremium": Valor total da cotação (prêmio líquido + impostos/IOF ou prêmio total anual), como um valor numérico decimal (ex: 2850.50). Não use vírgulas e não coloque R$.
6. "paymentOptions": Descreva brevemente as condições de pagamento (ex: 'Até 4x sem juros ou 10x com juros').
7. "deductibleType": Tipo da franquia principal (ex: Normal, Reduzida, Majorada, Isenta).
8. "coverages": Array contendo cada uma das coberturas listadas no documento. Cada cobertura deve ter:
   - "name": Nome claro da cobertura (ex: Compreensiva / Colisão e Incêndio, Danos Materiais a Terceiros, Danos Corporais a Terceiros, Danos Morais, Assistência 24h, Vidros / Faróis / Lanternas, Carro Reserva).
   - "limit": Valor do limite segurado (LMI ou Importância Segurada) formatado como string monetária (ex: R$ 100.000,00 ou 100% Tabela FIPE).
   - "deductible": Valor da franquia específica dessa cobertura, se houver (ex: R$ 3.200,00 ou Não aplicável).
9. "exclusions": Array de strings com observações cruciais, restrições ou exclusões importantes que o cliente precisa saber (ex: "Sem cobertura de retrovisores", "Franquia em dobro para motoristas jovens", "Carro reserva apenas por 7 dias").

Esquema do JSON esperado:
{
  "insurerName": "Nome da Seguradora",
  "clientName": "Nome do Cliente",
  "proposalNumber": "Número da Cotação",
  "branch": "Ramo do Seguro",
  "totalPremium": 0.00,
  "paymentOptions": "Forma de pagamento",
  "deductibleType": "Tipo de Franquia",
  "coverages": [
    {
      "name": "Nome da Cobertura",
      "limit": "Limite/LMI",
      "deductible": "Franquia"
    }
  ],
  "exclusions": [
    "Exclusão/Alerta 1",
    "Exclusão/Alerta 2"
  ]
}

Se o documento não possuir algum desses campos, tente preencher com informações coerentes ou deixe em branco. Retorne apenas o JSON de acordo com o esquema solicitado.`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data
                }
              },
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1
        }
      })
    });

    if (!response.ok) {
      const errData = await response.json();
      console.error("Erro na API do Gemini:", errData);
      throw new Error(errData.error?.message || `Erro da API do Gemini (Status ${response.status})`);
    }

    const resJson = await response.json();
    const textOutput = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!textOutput) {
      throw new Error("Não foi possível extrair dados válidos da resposta do Gemini.");
    }

    // Como pedimos responseMimeType: "application/json", o retorno deve ser um JSON válido
    return JSON.parse(textOutput.trim());
  } catch (error) {
    console.error("Falha ao analisar cotação com Gemini:", error);
    throw error;
  }
}

/**
 * Gera uma análise comparativa inteligente e simplificada das cotações
 * @param {Array} parsedQuotes Lista de cotações já estruturadas
 * @param {object} clientInfo Dados gerais da apresentação (nome do cliente, ramo, etc)
 * @param {string} apiKey Chave de API do Gemini
 */
export async function generateAIQuotesComparison(parsedQuotes, clientInfo, apiKey) {
  if (!apiKey) {
    throw new Error("Chave de API do Gemini não configurada.");
  }

  const model = "gemini-1.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const prompt = `Você é um consultor de seguros altamente experiente da corretora "4JGS Corretores de Seguros".
O seu papel é analisar as opções de cotações de seguros abaixo e criar uma explicação inteligente, imparcial, clara e amigável para o cliente ${clientInfo.clientName || 'Cliente'}.
O ramo do seguro é: ${clientInfo.branch || 'Seguro Geral'}.

Aqui estão as cotações coletadas das seguradoras:
${JSON.stringify(parsedQuotes, null, 2)}

Instruções para a explicação:
1. Linguagem clara: Explique termos complexos (como RCF, LMI ou Franquia) de forma extremamente simples para que qualquer pessoa entenda.
2. Destaques comparativos: Aponte qual seguradora é mais barata e qual é a mais completa.
3. Alertas importantes: Identifique "pegadinhas" ou detalhes cruciais, como:
   - Se uma seguradora tem cobertura de danos a terceiros (RCF) muito mais baixa que as outras.
   - Se a franquia de uma opção é muito maior (o que significa que o cliente pagará mais se bater o carro / acionar o seguro).
   - Se alguma seguradora oferece um benefício exclusivo (como melhor assistência 24h ou carro reserva melhor).
4. Recomendação de especialista: Com base no equilíbrio de preço, franquia e coberturas, faça uma recomendação fundamentada sobre qual é a opção de melhor custo-benefício. Seja sincero!
5. Formatação: Retorne o conteúdo formatado em Markdown limpo (use títulos curtos com ###, listas com marcadores (-) e negritos para dar ênfase). Não use títulos H1 (#) ou H2 (##) para encaixar perfeitamente na nossa página de apresentação. Divida a explicação em seções:
   - **Análise das Opções**: Comparação resumida das opções.
   - **Pontos de Atenção**: Alertas sobre franquias, terceiros e coberturas menores.
   - **Nossa Recomendação**: A sugestão da corretora fundamentada em termos de custo-benefício.

Por favor, escreva de forma acolhedora, transparente e profissional, valorizando a consultoria da corretora 4JGS Seguros.`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.3
        }
      })
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error?.message || `Erro da API ao gerar análise (Status ${response.status})`);
    }

    const resJson = await response.json();
    const textOutput = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!textOutput) {
      throw new Error("Não foi possível gerar a análise inteligente.");
    }

    return textOutput.trim();
  } catch (error) {
    console.error("Falha ao gerar comparação inteligente:", error);
    throw error;
  }
}
