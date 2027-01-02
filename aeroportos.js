// Aeroportos para a busca do formulário. Lista própria, do mais procurado ao menos procurado
// dentro de cada região. Qualquer outro código de 3 letras também é aceito no formulário.

// [código, cidade, nome do aeroporto, UF ou país, outras formas de procurar (separadas por vírgula)]
const BRAZIL = [
  ['GRU', 'São Paulo', 'Guarulhos', 'SP', 'cumbica, sampa'],
  ['CGH', 'São Paulo', 'Congonhas', 'SP', 'sampa'],
  ['VCP', 'Campinas', 'Viracopos', 'SP', 'sao paulo'],
  ['GIG', 'Rio de Janeiro', 'Galeão', 'RJ', 'tom jobim'],
  ['SDU', 'Rio de Janeiro', 'Santos Dumont', 'RJ', ''],
  ['BSB', 'Brasília', 'Juscelino Kubitschek', 'DF', ''],
  ['CNF', 'Belo Horizonte', 'Confins', 'MG', 'bh, tancredo neves'],
  ['PLU', 'Belo Horizonte', 'Pampulha', 'MG', 'bh'],
  ['SSA', 'Salvador', 'Luís Eduardo Magalhães', 'BA', ''],
  ['REC', 'Recife', 'Guararapes', 'PE', 'porto de galinhas'],
  ['FOR', 'Fortaleza', 'Pinto Martins', 'CE', ''],
  ['POA', 'Porto Alegre', 'Salgado Filho', 'RS', ''],
  ['CWB', 'Curitiba', 'Afonso Pena', 'PR', ''],
  ['FLN', 'Florianópolis', 'Hercílio Luz', 'SC', 'floripa'],
  ['BEL', 'Belém', 'Val-de-Cans', 'PA', ''],
  ['MAO', 'Manaus', 'Eduardo Gomes', 'AM', ''],
  ['NAT', 'Natal', 'São Gonçalo do Amarante', 'RN', 'pipa'],
  ['MCZ', 'Maceió', 'Zumbi dos Palmares', 'AL', 'maragogi'],
  ['JPA', 'João Pessoa', 'Castro Pinto', 'PB', ''],
  ['AJU', 'Aracaju', 'Santa Maria', 'SE', ''],
  ['SLZ', 'São Luís', 'Cunha Machado', 'MA', 'lencois maranhenses'],
  ['THE', 'Teresina', 'Petrônio Portella', 'PI', ''],
  ['VIX', 'Vitória', 'Eurico de Aguiar Salles', 'ES', ''],
  ['GYN', 'Goiânia', 'Santa Genoveva', 'GO', ''],
  ['CGB', 'Cuiabá', 'Marechal Rondon', 'MT', 'varzea grande, pantanal'],
  ['CGR', 'Campo Grande', 'Internacional', 'MS', ''],
  ['PMW', 'Palmas', 'Lysias Rodrigues', 'TO', 'jalapao'],
  ['PVH', 'Porto Velho', 'Jorge Teixeira', 'RO', ''],
  ['RBR', 'Rio Branco', 'Plácido de Castro', 'AC', ''],
  ['BVB', 'Boa Vista', 'Atlas Brasil Cantanhede', 'RR', ''],
  ['MCP', 'Macapá', 'Alberto Alcolumbre', 'AP', ''],
  ['BPS', 'Porto Seguro', 'Internacional', 'BA', 'trancoso, arraial d ajuda'],
  ['IGU', 'Foz do Iguaçu', 'Cataratas', 'PR', ''],
  ['NVT', 'Navegantes', 'Ministro Victor Konder', 'SC', 'balneario camboriu, itajai, blumenau'],
  ['FEN', 'Fernando de Noronha', 'Carlos Wilson', 'PE', ''],
  ['JJD', 'Jericoacoara', 'Ariston Pessoa', 'CE', 'jeri, cruz'],
  ['IOS', 'Ilhéus', 'Jorge Amado', 'BA', 'itacare'],
  ['VDC', 'Vitória da Conquista', 'Glauber Rocha', 'BA', ''],
  ['LEC', 'Lençóis', 'Horácio de Mattos', 'BA', 'chapada diamantina'],
  ['PNZ', 'Petrolina', 'Nilo Coelho', 'PE', 'juazeiro'],
  ['JDO', 'Juazeiro do Norte', 'Orlando Bezerra', 'CE', 'cariri'],
  ['CPV', 'Campina Grande', 'João Suassuna', 'PB', ''],
  ['IMP', 'Imperatriz', 'Renato Moreira', 'MA', ''],
  ['MVF', 'Mossoró', 'Dix-Sept Rosado', 'RN', ''],
  ['ARX', 'Aracati', 'Dragão do Mar', 'CE', 'canoa quebrada'],
  ['PHB', 'Parnaíba', 'João Silva Filho', 'PI', 'delta do parnaiba'],
  ['BRB', 'Barreirinhas', 'Regional', 'MA', 'lencois maranhenses'],
  ['CAU', 'Caruaru', 'Oscar Laranjeira', 'PE', ''],
  ['SET', 'Serra Talhada', 'Santa Magalhães', 'PE', ''],
  ['BRA', 'Barreiras', 'Regional', 'BA', ''],
  ['TXF', 'Teixeira de Freitas', '9 de Maio', 'BA', ''],
  ['PAV', 'Paulo Afonso', 'Regional', 'BA', ''],
  ['UNA', 'Una', 'Comandatuba', 'BA', 'ilha de comandatuba'],
  ['VAL', 'Valença', 'Regional', 'BA', 'morro de sao paulo'],
  ['FEC', 'Feira de Santana', 'João Durval Carneiro', 'BA', ''],
  ['GNM', 'Guanambi', 'Regional', 'BA', ''],
  ['UDI', 'Uberlândia', 'César Bombonato', 'MG', ''],
  ['UBA', 'Uberaba', 'Mário de Almeida Franco', 'MG', ''],
  ['MOC', 'Montes Claros', 'Mário Ribeiro', 'MG', ''],
  ['IZA', 'Juiz de Fora', 'Zona da Mata', 'MG', 'rio novo'],
  ['IPN', 'Ipatinga', 'Vale do Aço', 'MG', 'santana do paraiso'],
  ['GVR', 'Governador Valadares', 'Altino Machado', 'MG', ''],
  ['POJ', 'Patos de Minas', 'Regional', 'MG', ''],
  ['AAX', 'Araxá', 'Romeu Zema', 'MG', ''],
  ['VAG', 'Varginha', 'Trompowsky', 'MG', ''],
  ['PPY', 'Pouso Alegre', 'Regional', 'MG', ''],
  ['DIQ', 'Divinópolis', 'Brigadeiro Cabral', 'MG', ''],
  ['RAO', 'Ribeirão Preto', 'Leite Lopes', 'SP', ''],
  ['SJP', 'São José do Rio Preto', 'Eribelto Manoel Reino', 'SP', ''],
  ['PPB', 'Presidente Prudente', 'Adhemar de Barros', 'SP', ''],
  ['ARU', 'Araçatuba', 'Dario Guarita', 'SP', ''],
  ['MII', 'Marília', 'Frank Miloye Milenkovich', 'SP', ''],
  ['JTC', 'Bauru', 'Moussa Tobias (Arealva)', 'SP', ''],
  ['SJK', 'São José dos Campos', 'Urbano Stumpf', 'SP', ''],
  ['CFB', 'Cabo Frio', 'Internacional', 'RJ', 'buzios, arraial do cabo'],
  ['MEA', 'Macaé', 'Benedito Lacerda', 'RJ', ''],
  ['CAW', 'Campos dos Goytacazes', 'Bartolomeu Lisandro', 'RJ', ''],
  ['LDB', 'Londrina', 'José Richa', 'PR', ''],
  ['MGF', 'Maringá', 'Sílvio Name Júnior', 'PR', ''],
  ['CAC', 'Cascavel', 'Regional do Oeste', 'PR', ''],
  ['PGZ', 'Ponta Grossa', 'Sant’Ana', 'PR', ''],
  ['GPB', 'Guarapuava', 'Tancredo Thomas de Faria', 'PR', ''],
  ['PTO', 'Pato Branco', 'Juvenal Cardoso', 'PR', ''],
  ['UMU', 'Umuarama', 'Orlando de Carvalho', 'PR', ''],
  ['JOI', 'Joinville', 'Lauro Carneiro de Loyola', 'SC', ''],
  ['XAP', 'Chapecó', 'Serafin Enoss Bertaso', 'SC', ''],
  ['JJG', 'Jaguaruna', 'Humberto Ghizzo Bortoluzzi', 'SC', 'criciuma, tubarao'],
  ['EEA', 'Correia Pinto', 'Planalto Serrano', 'SC', 'lages'],
  ['CXJ', 'Caxias do Sul', 'Hugo Cantergiani', 'RS', 'gramado, canela, serra gaucha'],
  ['PFB', 'Passo Fundo', 'Lauro Kurtz', 'RS', ''],
  ['RIA', 'Santa Maria', 'Municipal', 'RS', ''],
  ['PET', 'Pelotas', 'João Simões Lopes Neto', 'RS', ''],
  ['URG', 'Uruguaiana', 'Rubem Berta', 'RS', ''],
  ['GEL', 'Santo Ângelo', 'Sepé Tiaraju', 'RS', 'missoes'],
  ['CLV', 'Caldas Novas', 'Nelson Rodrigues Guimarães', 'GO', ''],
  ['RVD', 'Rio Verde', 'Leite de Castro', 'GO', ''],
  ['OPS', 'Sinop', 'João Figueiredo', 'MT', ''],
  ['SMT', 'Sorriso', 'Adolino Bedin', 'MT', ''],
  ['AFL', 'Alta Floresta', 'Osvaldo Marques Dias', 'MT', ''],
  ['ROO', 'Rondonópolis', 'Maestro Marinho Franco', 'MT', ''],
  ['BPG', 'Barra do Garças', 'Municipal', 'MT', ''],
  ['BYO', 'Bonito', 'Regional', 'MS', ''],
  ['DOU', 'Dourados', 'Francisco de Matos Pereira', 'MS', ''],
  ['CMG', 'Corumbá', 'Internacional', 'MS', 'pantanal'],
  ['TJL', 'Três Lagoas', 'Plínio Alarcom', 'MS', ''],
  ['PMG', 'Ponta Porã', 'Internacional', 'MS', ''],
  ['STM', 'Santarém', 'Wilson Fonseca', 'PA', 'alter do chao'],
  ['MAB', 'Marabá', 'João Correa da Rocha', 'PA', ''],
  ['CKS', 'Parauapebas', 'Carajás', 'PA', ''],
  ['ATM', 'Altamira', 'Interestadual', 'PA', ''],
  ['ITB', 'Itaituba', 'Regional', 'PA', ''],
  ['CZS', 'Cruzeiro do Sul', 'Internacional', 'AC', ''],
  ['TBT', 'Tabatinga', 'Internacional', 'AM', ''],
  ['TFF', 'Tefé', 'Regional', 'AM', ''],
  ['PIN', 'Parintins', 'Júlio Belém', 'AM', ''],
  ['SJL', 'São Gabriel da Cachoeira', 'Regional', 'AM', ''],
  ['JPR', 'Ji-Paraná', 'José Coleto', 'RO', ''],
  ['BVH', 'Vilhena', 'Brigadeiro Camarão', 'RO', ''],
  ['OAL', 'Cacoal', 'Capital do Café', 'RO', ''],
  ['AUX', 'Araguaína', 'Municipal', 'TO', ''],
];

const WORLD = [
  // Portugal e Espanha
  ['LIS', 'Lisboa', 'Humberto Delgado', 'Portugal', 'lisbon, portela'],
  ['OPO', 'Porto', 'Francisco Sá Carneiro', 'Portugal', 'oporto'],
  ['FAO', 'Faro', 'Gago Coutinho', 'Portugal', 'algarve'],
  ['FNC', 'Funchal', 'Cristiano Ronaldo', 'Portugal', 'ilha da madeira'],
  ['PDL', 'Ponta Delgada', 'João Paulo II', 'Portugal', 'acores'],
  ['MAD', 'Madri', 'Barajas', 'Espanha', 'madrid'],
  ['BCN', 'Barcelona', 'El Prat', 'Espanha', ''],
  ['AGP', 'Málaga', 'Costa do Sol', 'Espanha', ''],
  ['VLC', 'Valência', 'Manises', 'Espanha', 'valencia'],
  ['SVQ', 'Sevilha', 'San Pablo', 'Espanha', 'sevilla'],
  ['BIO', 'Bilbao', 'Loiu', 'Espanha', ''],
  ['SCQ', 'Santiago de Compostela', 'Rosalía de Castro', 'Espanha', 'caminho de santiago'],
  ['PMI', 'Palma de Maiorca', 'Son Sant Joan', 'Espanha', 'mallorca'],
  ['IBZ', 'Ibiza', 'Internacional', 'Espanha', ''],
  ['TFS', 'Tenerife', 'Sul', 'Espanha', 'canarias'],
  // Resto da Europa
  ['CDG', 'Paris', 'Charles de Gaulle', 'França', 'roissy'],
  ['ORY', 'Paris', 'Orly', 'França', ''],
  ['NCE', 'Nice', 'Côte d’Azur', 'França', 'monaco'],
  ['LYS', 'Lyon', 'Saint-Exupéry', 'França', ''],
  ['MRS', 'Marselha', 'Provence', 'França', 'marseille'],
  ['TLS', 'Toulouse', 'Blagnac', 'França', ''],
  ['BOD', 'Bordeaux', 'Mérignac', 'França', 'bordeus'],
  ['LHR', 'Londres', 'Heathrow', 'Reino Unido', 'london, inglaterra'],
  ['LGW', 'Londres', 'Gatwick', 'Reino Unido', 'london, inglaterra'],
  ['STN', 'Londres', 'Stansted', 'Reino Unido', 'london, inglaterra'],
  ['LTN', 'Londres', 'Luton', 'Reino Unido', 'london, inglaterra'],
  ['MAN', 'Manchester', 'Internacional', 'Reino Unido', 'inglaterra'],
  ['EDI', 'Edimburgo', 'Internacional', 'Reino Unido', 'edinburgh, escocia'],
  ['DUB', 'Dublin', 'Internacional', 'Irlanda', ''],
  ['FCO', 'Roma', 'Fiumicino', 'Itália', 'rome'],
  ['CIA', 'Roma', 'Ciampino', 'Itália', 'rome'],
  ['MXP', 'Milão', 'Malpensa', 'Itália', 'milano, milan'],
  ['LIN', 'Milão', 'Linate', 'Itália', 'milano, milan'],
  ['BGY', 'Milão', 'Bérgamo', 'Itália', 'milano, milan, bergamo'],
  ['VCE', 'Veneza', 'Marco Polo', 'Itália', 'venezia, venice'],
  ['FLR', 'Florença', 'Peretola', 'Itália', 'firenze'],
  ['PSA', 'Pisa', 'Galileo Galilei', 'Itália', 'toscana'],
  ['BLQ', 'Bolonha', 'Guglielmo Marconi', 'Itália', 'bologna'],
  ['TRN', 'Turim', 'Caselle', 'Itália', 'torino'],
  ['NAP', 'Nápoles', 'Capodichino', 'Itália', 'napoli, costa amalfitana'],
  ['BRI', 'Bari', 'Palese', 'Itália', 'puglia'],
  ['CTA', 'Catânia', 'Fontanarossa', 'Itália', 'sicilia'],
  ['PMO', 'Palermo', 'Falcone Borsellino', 'Itália', 'sicilia'],
  ['FRA', 'Frankfurt', 'Internacional', 'Alemanha', ''],
  ['MUC', 'Munique', 'Franz Josef Strauss', 'Alemanha', 'munich, munchen'],
  ['BER', 'Berlim', 'Brandemburgo', 'Alemanha', 'berlin'],
  ['DUS', 'Düsseldorf', 'Internacional', 'Alemanha', ''],
  ['HAM', 'Hamburgo', 'Helmut Schmidt', 'Alemanha', 'hamburg'],
  ['CGN', 'Colônia', 'Bonn', 'Alemanha', 'koln, cologne'],
  ['STR', 'Stuttgart', 'Manfred Rommel', 'Alemanha', ''],
  ['ZRH', 'Zurique', 'Kloten', 'Suíça', 'zurich'],
  ['GVA', 'Genebra', 'Cointrin', 'Suíça', 'geneva'],
  ['VIE', 'Viena', 'Schwechat', 'Áustria', 'vienna, wien'],
  ['AMS', 'Amsterdã', 'Schiphol', 'Holanda', 'amsterdam, paises baixos'],
  ['BRU', 'Bruxelas', 'Zaventem', 'Bélgica', 'brussels'],
  ['CRL', 'Bruxelas', 'Charleroi', 'Bélgica', 'brussels'],
  ['LUX', 'Luxemburgo', 'Findel', 'Luxemburgo', ''],
  ['CPH', 'Copenhague', 'Kastrup', 'Dinamarca', 'copenhagen'],
  ['ARN', 'Estocolmo', 'Arlanda', 'Suécia', 'stockholm'],
  ['OSL', 'Oslo', 'Gardermoen', 'Noruega', ''],
  ['HEL', 'Helsinque', 'Vantaa', 'Finlândia', 'helsinki'],
  ['KEF', 'Reykjavik', 'Keflavik', 'Islândia', ''],
  ['PRG', 'Praga', 'Václav Havel', 'República Tcheca', 'prague'],
  ['BUD', 'Budapeste', 'Ferenc Liszt', 'Hungria', 'budapest'],
  ['WAW', 'Varsóvia', 'Chopin', 'Polônia', 'warsaw'],
  ['KRK', 'Cracóvia', 'João Paulo II', 'Polônia', 'krakow'],
  ['ATH', 'Atenas', 'Eleftherios Venizelos', 'Grécia', 'athens'],
  ['JTR', 'Santorini', 'Thira', 'Grécia', ''],
  ['JMK', 'Mykonos', 'Internacional', 'Grécia', 'miconos'],
  ['IST', 'Istambul', 'Internacional', 'Turquia', 'istanbul'],
  ['SAW', 'Istambul', 'Sabiha Gökçen', 'Turquia', 'istanbul'],
  ['ZAG', 'Zagreb', 'Franjo Tudman', 'Croácia', ''],
  ['DBV', 'Dubrovnik', 'Internacional', 'Croácia', ''],
  ['BEG', 'Belgrado', 'Nikola Tesla', 'Sérvia', 'belgrade'],
  ['OTP', 'Bucareste', 'Henri Coanda', 'Romênia', 'bucharest'],
  ['SOF', 'Sófia', 'Internacional', 'Bulgária', ''],
  ['MLA', 'Malta', 'Luqa', 'Malta', 'valeta'],
  // América do Sul
  ['EZE', 'Buenos Aires', 'Ezeiza', 'Argentina', ''],
  ['AEP', 'Buenos Aires', 'Aeroparque', 'Argentina', ''],
  ['COR', 'Córdoba', 'Ambrosio Taravella', 'Argentina', ''],
  ['MDZ', 'Mendoza', 'El Plumerillo', 'Argentina', ''],
  ['BRC', 'Bariloche', 'Teniente Luis Candelaria', 'Argentina', ''],
  ['ROS', 'Rosário', 'Islas Malvinas', 'Argentina', 'rosario'],
  ['SLA', 'Salta', 'Martín Miguel de Güemes', 'Argentina', ''],
  ['IGR', 'Puerto Iguazú', 'Cataratas', 'Argentina', 'foz do iguacu'],
  ['FTE', 'El Calafate', 'Armando Tola', 'Argentina', 'patagonia'],
  ['USH', 'Ushuaia', 'Malvinas Argentinas', 'Argentina', 'patagonia'],
  ['MVD', 'Montevidéu', 'Carrasco', 'Uruguai', 'montevideo'],
  ['PDP', 'Punta del Este', 'Laguna del Sauce', 'Uruguai', ''],
  ['ASU', 'Assunção', 'Silvio Pettirossi', 'Paraguai', 'asuncion'],
  ['AGT', 'Ciudad del Este', 'Guaraní', 'Paraguai', ''],
  ['SCL', 'Santiago', 'Arturo Merino Benítez', 'Chile', ''],
  ['CJC', 'Calama', 'El Loa', 'Chile', 'atacama'],
  ['PUQ', 'Punta Arenas', 'Carlos Ibáñez', 'Chile', 'patagonia'],
  ['LIM', 'Lima', 'Jorge Chávez', 'Peru', ''],
  ['CUZ', 'Cusco', 'Velasco Astete', 'Peru', 'machu picchu, cuzco'],
  ['LPB', 'La Paz', 'El Alto', 'Bolívia', ''],
  ['VVI', 'Santa Cruz de la Sierra', 'Viru Viru', 'Bolívia', ''],
  ['BOG', 'Bogotá', 'El Dorado', 'Colômbia', ''],
  ['MDE', 'Medellín', 'José María Córdova', 'Colômbia', ''],
  ['CTG', 'Cartagena', 'Rafael Núñez', 'Colômbia', ''],
  ['ADZ', 'San Andrés', 'Gustavo Rojas Pinilla', 'Colômbia', ''],
  ['CLO', 'Cali', 'Alfonso Bonilla Aragón', 'Colômbia', ''],
  ['UIO', 'Quito', 'Mariscal Sucre', 'Equador', ''],
  ['GYE', 'Guayaquil', 'José Joaquín de Olmedo', 'Equador', ''],
  ['CCS', 'Caracas', 'Simón Bolívar', 'Venezuela', ''],
  ['CAY', 'Caiena', 'Félix Eboué', 'Guiana Francesa', 'cayenne'],
  ['GEO', 'Georgetown', 'Cheddi Jagan', 'Guiana', ''],
  ['PBM', 'Paramaribo', 'Johan Adolf Pengel', 'Suriname', ''],
  // Caribe, América Central e México
  ['CUN', 'Cancún', 'Internacional', 'México', 'playa del carmen, tulum'],
  ['MEX', 'Cidade do México', 'Benito Juárez', 'México', 'mexico city'],
  ['GDL', 'Guadalajara', 'Miguel Hidalgo', 'México', ''],
  ['MTY', 'Monterrey', 'Mariano Escobedo', 'México', ''],
  ['SJD', 'Los Cabos', 'Internacional', 'México', 'san jose del cabo'],
  ['PUJ', 'Punta Cana', 'Internacional', 'República Dominicana', ''],
  ['SDQ', 'Santo Domingo', 'Las Américas', 'República Dominicana', ''],
  ['CUR', 'Curaçao', 'Hato', 'Curaçao', 'willemstad'],
  ['AUA', 'Aruba', 'Rainha Beatrix', 'Aruba', 'oranjestad'],
  ['SXM', 'St. Maarten', 'Princesa Juliana', 'Caribe', 'sao martinho, saint martin'],
  ['BGI', 'Bridgetown', 'Grantley Adams', 'Barbados', ''],
  ['MBJ', 'Montego Bay', 'Sangster', 'Jamaica', ''],
  ['NAS', 'Nassau', 'Lynden Pindling', 'Bahamas', ''],
  ['SJU', 'San Juan', 'Luis Muñoz Marín', 'Porto Rico', ''],
  ['HAV', 'Havana', 'José Martí', 'Cuba', ''],
  ['PTY', 'Cidade do Panamá', 'Tocumen', 'Panamá', 'panama city'],
  ['SJO', 'San José', 'Juan Santamaría', 'Costa Rica', ''],
  ['GUA', 'Cidade da Guatemala', 'La Aurora', 'Guatemala', ''],
  ['SAL', 'San Salvador', 'Óscar Romero', 'El Salvador', ''],
  // Estados Unidos e Canadá
  ['MIA', 'Miami', 'Internacional', 'Estados Unidos', 'florida'],
  ['MCO', 'Orlando', 'Internacional', 'Estados Unidos', 'florida, disney'],
  ['FLL', 'Fort Lauderdale', 'Hollywood', 'Estados Unidos', 'florida, miami'],
  ['TPA', 'Tampa', 'Internacional', 'Estados Unidos', 'florida'],
  ['JFK', 'Nova York', 'John F. Kennedy', 'Estados Unidos', 'new york, ny, nova iorque'],
  ['EWR', 'Nova York', 'Newark', 'Estados Unidos', 'new york, ny, nova iorque'],
  ['LGA', 'Nova York', 'LaGuardia', 'Estados Unidos', 'new york, ny, nova iorque'],
  ['BOS', 'Boston', 'Logan', 'Estados Unidos', ''],
  ['IAD', 'Washington', 'Dulles', 'Estados Unidos', ''],
  ['DCA', 'Washington', 'Ronald Reagan', 'Estados Unidos', ''],
  ['BWI', 'Baltimore', 'Thurgood Marshall', 'Estados Unidos', 'washington'],
  ['PHL', 'Filadélfia', 'Internacional', 'Estados Unidos', 'philadelphia'],
  ['ATL', 'Atlanta', 'Hartsfield-Jackson', 'Estados Unidos', ''],
  ['CLT', 'Charlotte', 'Douglas', 'Estados Unidos', ''],
  ['ORD', 'Chicago', 'O’Hare', 'Estados Unidos', ''],
  ['MDW', 'Chicago', 'Midway', 'Estados Unidos', ''],
  ['DFW', 'Dallas', 'Fort Worth', 'Estados Unidos', 'texas'],
  ['IAH', 'Houston', 'George Bush', 'Estados Unidos', 'texas'],
  ['AUS', 'Austin', 'Bergstrom', 'Estados Unidos', 'texas'],
  ['MSY', 'Nova Orleans', 'Louis Armstrong', 'Estados Unidos', 'new orleans'],
  ['DEN', 'Denver', 'Internacional', 'Estados Unidos', ''],
  ['LAS', 'Las Vegas', 'Harry Reid', 'Estados Unidos', ''],
  ['LAX', 'Los Angeles', 'Internacional', 'Estados Unidos', 'california'],
  ['SFO', 'São Francisco', 'Internacional', 'Estados Unidos', 'california, san francisco'],
  ['SAN', 'San Diego', 'Internacional', 'Estados Unidos', 'california'],
  ['SEA', 'Seattle', 'Tacoma', 'Estados Unidos', ''],
  ['PHX', 'Phoenix', 'Sky Harbor', 'Estados Unidos', ''],
  ['SLC', 'Salt Lake City', 'Internacional', 'Estados Unidos', ''],
  ['MSP', 'Minneapolis', 'Saint Paul', 'Estados Unidos', ''],
  ['DTW', 'Detroit', 'Metropolitano', 'Estados Unidos', ''],
  ['HNL', 'Honolulu', 'Daniel K. Inouye', 'Estados Unidos', 'havai'],
  ['YYZ', 'Toronto', 'Pearson', 'Canadá', ''],
  ['YUL', 'Montreal', 'Trudeau', 'Canadá', ''],
  ['YVR', 'Vancouver', 'Internacional', 'Canadá', ''],
  ['YYC', 'Calgary', 'Internacional', 'Canadá', ''],
  ['YOW', 'Ottawa', 'Macdonald-Cartier', 'Canadá', ''],
  ['YQB', 'Quebec', 'Jean Lesage', 'Canadá', ''],
  // África e Oriente Médio
  ['JNB', 'Joanesburgo', 'O. R. Tambo', 'África do Sul', 'johannesburg'],
  ['CPT', 'Cidade do Cabo', 'Internacional', 'África do Sul', 'cape town'],
  ['LAD', 'Luanda', 'Quatro de Fevereiro', 'Angola', ''],
  ['NBJ', 'Luanda', 'Dr. António Agostinho Neto', 'Angola', ''],
  ['MPM', 'Maputo', 'Mavalane', 'Moçambique', ''],
  ['RAI', 'Praia', 'Nelson Mandela', 'Cabo Verde', ''],
  ['SID', 'Ilha do Sal', 'Amílcar Cabral', 'Cabo Verde', ''],
  ['CMN', 'Casablanca', 'Mohammed V', 'Marrocos', ''],
  ['RAK', 'Marrakech', 'Menara', 'Marrocos', ''],
  ['CAI', 'Cairo', 'Internacional', 'Egito', ''],
  ['ADD', 'Adis Abeba', 'Bole', 'Etiópia', ''],
  ['NBO', 'Nairóbi', 'Jomo Kenyatta', 'Quênia', ''],
  ['LOS', 'Lagos', 'Murtala Muhammed', 'Nigéria', ''],
  ['DSS', 'Dacar', 'Blaise Diagne', 'Senegal', 'dakar'],
  ['DXB', 'Dubai', 'Internacional', 'Emirados Árabes', ''],
  ['AUH', 'Abu Dhabi', 'Zayed', 'Emirados Árabes', ''],
  ['DOH', 'Doha', 'Hamad', 'Catar', 'qatar'],
  ['TLV', 'Tel Aviv', 'Ben Gurion', 'Israel', 'jerusalem'],
  ['AMM', 'Amã', 'Rainha Alia', 'Jordânia', 'amman, petra'],
  ['BEY', 'Beirute', 'Rafic Hariri', 'Líbano', 'beirut'],
  ['RUH', 'Riad', 'Rei Khalid', 'Arábia Saudita', 'riyadh'],
  // Ásia e Oceania
  ['HND', 'Tóquio', 'Haneda', 'Japão', 'tokyo, toquio'],
  ['NRT', 'Tóquio', 'Narita', 'Japão', 'tokyo, toquio'],
  ['KIX', 'Osaka', 'Kansai', 'Japão', 'kyoto, quioto'],
  ['ICN', 'Seul', 'Incheon', 'Coreia do Sul', 'seoul'],
  ['PEK', 'Pequim', 'Capital', 'China', 'beijing'],
  ['PKX', 'Pequim', 'Daxing', 'China', 'beijing'],
  ['PVG', 'Xangai', 'Pudong', 'China', 'shanghai'],
  ['HKG', 'Hong Kong', 'Chek Lap Kok', 'China', ''],
  ['TPE', 'Taipé', 'Taoyuan', 'Taiwan', 'taipei'],
  ['SIN', 'Singapura', 'Changi', 'Singapura', 'singapore'],
  ['BKK', 'Bangkok', 'Suvarnabhumi', 'Tailândia', ''],
  ['HKT', 'Phuket', 'Internacional', 'Tailândia', ''],
  ['KUL', 'Kuala Lumpur', 'Internacional', 'Malásia', ''],
  ['DPS', 'Bali', 'Denpasar', 'Indonésia', ''],
  ['CGK', 'Jacarta', 'Soekarno-Hatta', 'Indonésia', 'jakarta'],
  ['MNL', 'Manila', 'Ninoy Aquino', 'Filipinas', ''],
  ['SGN', 'Ho Chi Minh', 'Tan Son Nhat', 'Vietnã', 'saigon'],
  ['HAN', 'Hanói', 'Noi Bai', 'Vietnã', ''],
  ['DEL', 'Nova Délhi', 'Indira Gandhi', 'Índia', 'delhi'],
  ['BOM', 'Mumbai', 'Chhatrapati Shivaji', 'Índia', 'bombaim'],
  ['MLE', 'Malé', 'Velana', 'Maldivas', 'maldives'],
  ['SYD', 'Sydney', 'Kingsford Smith', 'Austrália', ''],
  ['MEL', 'Melbourne', 'Tullamarine', 'Austrália', ''],
  ['BNE', 'Brisbane', 'Internacional', 'Austrália', ''],
  ['PER', 'Perth', 'Internacional', 'Austrália', ''],
  ['AKL', 'Auckland', 'Internacional', 'Nova Zelândia', ''],
];

const STATES = {
  AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal',
  ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso',
  PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte',
  RO: 'Rondônia', RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina', SE: 'Sergipe', SP: 'São Paulo', TO: 'Tocantins',
};

// Outros nomes e siglas de países.
const COUNTRY_NAMES = {
  'Estados Unidos': ['eua', 'usa', 'estados unidos da america'],
  'Reino Unido': ['uk', 'gra bretanha'],
  'Holanda': ['paises baixos'],
  'República Tcheca': ['tchequia', 'chequia'],
  'República Dominicana': ['dominicana'],
  'Emirados Árabes': ['emirados arabes unidos', 'eau'],
  'Arábia Saudita': ['arabia'],
  'Coreia do Sul': ['coreia'],
  'Catar': ['qatar'],
  'Vietnã': ['vietnam'],
};

/** Sem acento e em minúsculas, para comparar o que a pessoa digita. */
export function normalize(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const AIRPORTS = [...BRAZIL, ...WORLD].map(([code, city, name, region, extra]) => {
  const state = STATES[region];
  const regions = state ? [normalize(state), 'brasil'] : [normalize(region), ...(COUNTRY_NAMES[region] ?? [])];
  const cityKey = normalize(city);
  const aliases = extra ? extra.split(', ') : [];
  return {
    code,
    city,
    name,
    region,
    cityKey,
    places: [cityKey, ...aliases],
    regions,
    words: [cityKey, normalize(name), ...aliases, ...regions, region.toLowerCase(), code.toLowerCase()].join(' ').split(' '),
  };
});

const BY_CODE = new Map(AIRPORTS.map((airport) => [airport.code, airport]));

export function findAirport(code) {
  return BY_CODE.get(String(code ?? '').toUpperCase()) ?? null;
}

/** "São Paulo". Código fora da lista volta como veio. */
export function cityName(code) {
  return findAirport(code)?.city ?? String(code ?? '');
}

/** "São Paulo, Guarulhos (GRU)", o texto que fica no campo depois da escolha. */
export function airportLabel(code) {
  const airport = findAirport(code);
  if (!airport) return String(code ?? '');
  const name = airport.name === 'Internacional' || airport.name === 'Regional' || airport.name === 'Municipal'
    ? ''
    : `, ${airport.name}`;
  return `${airport.city}${name} (${airport.code})`;
}

/** O texto é o nome (ou a sigla) de um país ou estado? */
export function isRegion(text) {
  const query = normalize(text);
  return AIRPORTS.some((airport) => airport.regions.includes(query));
}

// Do mais ao menos parecido com o que foi digitado.
const RANK = { code: 0, city: 1, alias: 2, region: 3, cityStart: 4, aliasStart: 5, regionStart: 6, words: 7 };

function rankOf(airport, query, typed) {
  if (airport.code.toLowerCase() === query) return RANK.code;
  if (airport.cityKey === query) return RANK.city;
  if (airport.places.includes(query)) return RANK.alias;
  if (airport.regions.includes(query)) return RANK.region;
  if (airport.cityKey.startsWith(query)) return RANK.cityStart;
  if (airport.places.some((place) => place.startsWith(query))) return RANK.aliasStart;
  if (airport.regions.some((region) => region.startsWith(query))) return RANK.regionStart;
  if (typed.every((word) => airport.words.some((known) => known.startsWith(word)))) return RANK.words;
  return Infinity;
}

/** Tira o que só atrapalha: quem digita "São Paulo" quer a cidade, não o estado nem o Morro de São Paulo. */
function worthShowing(found) {
  const has = (test) => found.some(({ rank }) => test(rank));
  if (has((rank) => rank === RANK.city)) {
    return found.filter(({ rank }) => rank !== RANK.region && rank < RANK.regionStart);
  }
  return has((rank) => rank < RANK.regionStart) ? found.filter(({ rank }) => rank < RANK.regionStart) : found;
}

/** Uma letra trocada, sobrando, faltando ou fora de ordem. */
function isTypo(a, b) {
  if (a === b) return true;
  let same = 0;
  while (a[same] === b[same]) same += 1;
  const [restA, restB] = [a.slice(same), b.slice(same)];
  return restA.slice(1) === restB.slice(1)
    || restA.slice(1) === restB
    || restA === restB.slice(1)
    || (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2));
}

/** A palavra digitada, inteira ou pela metade, é quase a palavra conhecida? */
const isNear = (word, known) =>
  known.startsWith(word)
  || (word.length >= 5 && [0, 1, -1].some((extra) => isTypo(word, known.slice(0, word.length + extra))));

/** Só para quando nada foi encontrado: "curtiba", "sao paolo". */
function nearMatches(typed) {
  const startsNear = (phrase) => {
    const known = phrase.split(' ');
    return typed.length <= known.length && typed.every((word, i) => isNear(word, known[i]));
  };
  const attempts = [
    (airport) => airport.places.some(startsNear),
    (airport) => airport.regions.some(startsNear),
    (airport) => typed.every((word) => airport.words.some((known) => isNear(word, known))),
  ];
  for (const attempt of attempts) {
    const found = AIRPORTS.filter(attempt);
    if (found.length) return found;
  }
  return [];
}

/**
 * Busca por cidade, aeroporto, estado, país ou código.
 * total = quantos combinam (a lista mostra até o limite); near = só achou tolerando erro de digitação.
 */
export function searchAirports(text, limit = 8) {
  const query = normalize(text);
  if (!query) return { items: [], total: 0, near: false };
  const typed = query.split(' ');
  const exact = worthShowing(
    AIRPORTS.map((airport, order) => ({ airport, order, rank: rankOf(airport, query, typed) }))
      .filter(({ rank }) => rank !== Infinity),
  ).sort((a, b) => a.rank - b.rank || a.order - b.order).map(({ airport }) => airport);
  const found = exact.length ? exact : nearMatches(typed);
  return { items: found.slice(0, limit), total: found.length, near: !exact.length && found.length > 0 };
}

/**
 * Descobre o código sem perguntar, só quando não há dúvida: o texto é um código da lista,
 * o próprio texto que o campo mostra ou o nome de uma cidade com um único aeroporto.
 */
export function resolveAirport(text) {
  const typed = String(text ?? '').trim();
  const code = typed.match(/\(([A-Za-z]{3})\)$/)?.[1] ?? typed;
  const listed = findAirport(code);
  if (listed) return listed.code;
  const query = normalize(typed);
  const sameCity = query ? AIRPORTS.filter((airport) => airport.cityKey === query) : [];
  return sameCity.length === 1 ? sameCity[0].code : null;
}
