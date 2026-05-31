import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Diamond, 
  Circle, 
  Triangle,
  AlertCircle,
  Compass
} from 'lucide-react';
import linesData from './data/lines.json';
import ratpBusTermini from './data/ratp_bus_termini.json';


// Filter out TER lines completely
const cleanLinesData = (linesData as Line[]).filter(line => {
  const nameUpper = (line.name || '').toUpperCase();
  const shortNameUpper = (line.shortName || '').toUpperCase();
  const networkUpper = (line.network || '').toUpperCase();
  const groupUpper = (line.group || '').toUpperCase();
  
  return !(
    shortNameUpper === 'TER' ||
    shortNameUpper === 'TER BUS' ||
    networkUpper === 'TER' ||
    nameUpper.startsWith('TER') ||
    nameUpper.startsWith('REMPLACEMENT TER') ||
    groupUpper.startsWith('TER ')
  );
});

// Helper to identify RER and Transilien lines
const isRerOrTransilien = (line: Line): boolean => {
  if (line.mode !== 'train') return false;
  const shortUpper = line.shortName.toUpperCase().trim();
  const rerKeys = ['A', 'B', 'C', 'D', 'E', 'V'];
  const transKeys = ['H', 'J', 'K', 'L', 'N', 'P', 'R', 'U'];
  const cleanShort = shortUpper.replace('RER ', '').replace('LIGNE ', '');
  return rerKeys.includes(cleanShort) || transKeys.includes(cleanShort);
};

interface Line {
  id: string;
  name: string;
  shortName: string;
  mode: string; // 'metro' | 'train' | 'tram' | 'bus' | 'other'
  submode: string;
  color: string;
  textColor: string;
  operator: string;
  network: string;
  group: string;
}

// Helper to determine Terminus 1 and Terminus 2 for any transit line
const getTermini = (line: Line): { t1: string; t2: string } => {
  const shortNameUpper = line.shortName.toUpperCase().trim();

  // 1. Métro mappings
  if (line.mode === 'metro') {
    const metroTermini: Record<string, [string, string]> = {
      '1': ['La Défense', 'Château de Vincennes'],
      '2': ['Porte Dauphine', 'Nation'],
      '3': ['Pont de Levallois', 'Gallieni'],
      '3B': ['Porte des Lilas', 'Gambetta'],
      '3BIS': ['Porte des Lilas', 'Gambetta'],
      '4': ['Porte de Clignancourt', 'Bagneux - Lucie Aubrac'],
      '5': ['Bobigny - Pablo Picasso', 'Place d\'Italie'],
      '6': ['Charles de Gaulle - Étoile', 'Nation'],
      '7': ['La Courneuve - 8 Mai 1945', 'Mairie d\'Ivry / Villejuif'],
      '7B': ['Louis Blanc', 'Pré-Saint-Gervais'],
      '7BIS': ['Louis Blanc', 'Pré-Saint-Gervais'],
      '8': ['Balard', 'Pointe du Lac'],
      '9': ['Pont de Sèvres', 'Mairie de Montreuil'],
      '10': ['Boulogne - Pont de St-Cloud', 'Gare d\'Austerlitz'],
      '11': ['Châtelet', 'Rosny - Bois-Perrier'],
      '12': ['Mairie d\'Aubervilliers', 'Mairie d\'Issy'],
      '13': ['Les Courtilles / St-Denis', 'Châtillon - Montrouge'],
      '14': ['Saint-Denis Pleyel', 'Aéroport d\'Orly']
    };
    if (metroTermini[shortNameUpper]) {
      return { t1: metroTermini[shortNameUpper][0], t2: metroTermini[shortNameUpper][1] };
    }
  }

  // 2. RER / Train mappings
  if (line.mode === 'train') {
    // Check historical RER
    const rerTermini: Record<string, [string, string]> = {
      'A': ['St-Germain-en-Laye / Cergy / Poissy', 'Boissy-St-Léger / Marne-la-Vallée'],
      'B': ['Aéroport CDG / Mitry-Claye', 'St-Rémy-lès-Chevreuse / Robinson'],
      'C': ['Pontoise / Versailles / St-Quentin', 'Massy-Palaiseau / Dourdan / Étampes'],
      'D': ['Creil / Orry-la-Ville', 'Melun / Corbeil-Essonnes / Malesherbes'],
      'E': ['Nanterre-La Folie', 'Chelles-Gournay / Tournan'],
      'V': ['Versailles Chantiers', 'Massy-Palaiseau']
    };
    const key = shortNameUpper.replace('RER ', '');
    if (rerTermini[key]) {
      return { t1: rerTermini[key][0], t2: rerTermini[key][1] };
    }

    // Transilien lines
    const transTermini: Record<string, [string, string]> = {
      'H': ['Paris Nord', 'Pontoise / Persan / Luzarches'],
      'J': ['Paris Saint-Lazare', 'Ermont-Eaubonne / Gisors / Mantes'],
      'K': ['Paris Nord', 'Crépy-en-Valois'],
      'L': ['Paris Saint-Lazare', 'Cergy-le-Haut / Versailles / St-Nom'],
      'N': ['Paris Montparnasse', 'Mantes-la-Jolie / Dreux / Rambouillet'],
      'P': ['Paris Est', 'Château-Thierry / Provins / Coulommiers'],
      'R': ['Paris Lyon', 'Montereau / Montargis'],
      'U': ['La Défense', 'La Verrière']
    };
    const keyTrans = shortNameUpper.replace('LIGNE ', '');
    if (transTermini[keyTrans]) {
      return { t1: transTermini[keyTrans][0], t2: transTermini[keyTrans][1] };
    }
  }

  // 3. Tramway mappings
  if (line.mode === 'tram') {
    const tramTermini: Record<string, [string, string]> = {
      'T1': ['Asnières-Gennevilliers - Les Courtilles', 'Noisy-le-Sec'],
      'T2': ['Pont de Bezons', 'Porte de Versailles'],
      'T3A': ['Pont du Garigliano', 'Porte de Vincennes'],
      'T3B': ['Porte de Vincennes', 'Porte de Dauphine'],
      'T4': ['Bondy', 'Aulnay-sous-Bois / Hôpital de Montfermeil'],
      'T5': ['Marché de Saint-Denis', 'Garges-Sarcelles'],
      'T6': ['Châtillon - Montrouge', 'Viroflay-Rive-Droite'],
      'T7': ['Villejuif - Louis Aragon', 'Athis-Mons - Porte de l\'Essonne'],
      'T8': ['Saint-Denis - Porte de Paris', 'Villetaneuse / Épinay-Orgemont'],
      'T9': ['Porte de Choisy', 'Orly - Gaston Viens'],
      'T10': ['La Croix de Berny', 'Jardin Parisien'],
      'T11': ['Épinay-sur-Seine', 'Le Bourget'],
      'T12': ['Massy-Palaiseau', 'Évry-Courcouronnes'],
      'T13': ['Saint-Germain-en-Laye', 'Saint-Cyr']
    };
    if (tramTermini[shortNameUpper]) {
      return { t1: tramTermini[shortNameUpper][0], t2: tramTermini[shortNameUpper][1] };
    }
  }

  // 4. RATP and other mapped bus termini dictionary
  if (line.mode === 'bus') {
    const termini = (ratpBusTermini as Record<string, string[]>)[line.shortName];
    if (termini && termini.length >= 2) {
      return { t1: termini[0], t2: termini[1] };
    }
  }



  // 5. Generic processing for buses and other lines
  let cleanGroup = (line.group || '').trim();

  // Strip redundant prefixes like line number, shortName, network or specific tags at the start
  const prefixesToStrip = [
    line.name + ' - ',
    line.shortName + ' - ',
    line.name + ' <> ',
    line.shortName + ' <> ',
    'NOCTILIEN - ',
    'NOCTILIEN PARIS - ',
    'NOCTILIEN ',
    'LIGNE NOCTILIEN - ',
    'LIGNE NOCTILIEN ',
    'Bus soirée - ',
    'Bus soirée (divergent) - ',
    'Bus soirée ',
    'Filéo - '
  ];

  let stripped = true;
  while (stripped) {
    stripped = false;
    for (const prefix of prefixesToStrip) {
      if (cleanGroup.toLowerCase().startsWith(prefix.toLowerCase())) {
        cleanGroup = cleanGroup.substring(prefix.length).trim();
        stripped = true;
        break; // Start the loop over
      }
    }
  }

  // Detect and split on the first occurrence of common separators
  const separators = [' <> ', '<>', ' -- ', ' - '];
  let t1 = '';
  let t2 = '';
  let foundSep = '';

  for (const sep of separators) {
    if (cleanGroup.includes(sep)) {
      foundSep = sep;
      break;
    }
  }

  if (foundSep) {
    const index = cleanGroup.indexOf(foundSep);
    t1 = cleanGroup.substring(0, index).trim();
    t2 = cleanGroup.substring(index + foundSep.length).trim();
  } else {
    // If no separator, use the cleaned group name if it is not numeric or equal to the shortName
    const isGroupNumericOrCode = /^\d+$/.test(cleanGroup) || cleanGroup === line.shortName || cleanGroup === line.name;
    if (cleanGroup && !isGroupNumericOrCode) {
      t1 = cleanGroup;
      t2 = line.network !== 'Inconnu' ? line.network : '';
    } else {
      t1 = line.name || 'Ligne commerciale';
      t2 = line.network !== 'Inconnu' ? line.network : '';
    }
  }

  // De-duplicate if t1 and t2 represent the same string (e.g. circular routes)
  if (t1.toLowerCase() === t2.toLowerCase()) {
    t2 = '';
  }

  return { t1, t2 };
};

export default function App() {
  // Page tabs state: 'accueil' | 'carte' | 'historique'
  const [activeTab, setActiveTab] = useState<'accueil' | 'carte' | 'historique'>('accueil');

  // Accordion state for Accueil page: 'metro' | 'rer' | 'tramway' | 'bus' | 'other' | null
  const [openCategory, setOpenCategory] = useState<'metro' | 'rer' | 'tramway' | 'bus' | 'other' | null>(null);

  // Checked lines set stored in localStorage
  const [riddenIds, setRiddenIds] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('super-idf-ridden-lines');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return new Set(parsed);
        }
      } catch (e) {
        console.error("Error loading ridden lines:", e);
      }
    }
    return new Set<string>();
  });

  // Checked lines dates stored in localStorage (mapping lineId -> dateString "JJ/MM/AAAA")
  const [riddenDates, setRiddenDates] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('super-idf-ridden-dates');
    let dates: Record<string, string> = {};
    if (saved) {
      try {
        dates = JSON.parse(saved);
      } catch (e) {
        console.error("Error loading ridden dates:", e);
      }
    }
    
    // Auto-migration for backward compatibility: if a line is in riddenIds but has no date, initialize with today's date
    const savedLines = localStorage.getItem('super-idf-ridden-lines');
    if (savedLines) {
      try {
        const parsed = JSON.parse(savedLines);
        if (Array.isArray(parsed)) {
          const today = new Date();
          const dd = String(today.getDate()).padStart(2, '0');
          const mm = String(today.getMonth() + 1).padStart(2, '0');
          const yyyy = today.getFullYear();
          const dateStr = `${dd}/${mm}/${yyyy}`;
          for (const id of parsed) {
            if (!dates[id]) {
              dates[id] = dateStr;
            }
          }
        }
      } catch (e) {}
    }
    return dates;
  });

  // Selected line for details popup modal
  const [selectedLine, setSelectedLine] = useState<Line | null>(null);

  // History tab sorting states
  const [historySortCriteria, setHistorySortCriteria] = useState<'date' | 'numero' | 'categorie' | 'operateur'>('date');
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [historyOpenCategory, setHistoryOpenCategory] = useState<string | null>(null);
  const [historyOpenOperator, setHistoryOpenOperator] = useState<string | null>(null);


  // Inline search filters for each accordion category
  const [searchQueries, setSearchQueries] = useState({
    metro: '',
    rer: '',
    tramway: '',
    bus: '',
    other: ''
  });

  // Limit rendering count for pagination (primarily for Bus)
  const [busLimit, setBusLimit] = useState(300);

  const [metroLimit, setMetroLimit] = useState(30);
  const [rerLimit, setRerLimit] = useState(30);
  const [tramwayLimit, setTramwayLimit] = useState(30);
  const [otherLimit, setOtherLimit] = useState(30);

  // Sync checked lines and dates to localStorage
  useEffect(() => {
    localStorage.setItem('super-idf-ridden-lines', JSON.stringify(Array.from(riddenIds)));
  }, [riddenIds]);

  useEffect(() => {
    localStorage.setItem('super-idf-ridden-dates', JSON.stringify(riddenDates));
  }, [riddenDates]);

  // Handle accordion toggle (clicking an open one closes it, clicking a closed one closes others and opens it)
  const toggleAccordion = (category: 'metro' | 'rer' | 'tramway' | 'bus' | 'other') => {
    setOpenCategory(prev => prev === category ? null : category);
  };

  // Toggle ridden checkbox state
  const toggleLine = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering card actions twice
    setRiddenIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setRiddenDates(dates => {
          const nextDates = { ...dates };
          delete nextDates[id];
          return nextDates;
        });
      } else {
        next.add(id);
        const today = new Date();
        const dd = String(today.getDate()).padStart(2, '0');
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const yyyy = today.getFullYear();
        const dateStr = `${dd}/${mm}/${yyyy}`;
        setRiddenDates(dates => ({ ...dates, [id]: dateStr }));
      }
      return next;
    });
  };

  // Reset pagination lists when their inline search terms change
  useEffect(() => {
    setBusLimit(300);
  }, [searchQueries.bus]);

  useEffect(() => {
    setMetroLimit(30);
  }, [searchQueries.metro]);
  useEffect(() => {
    setRerLimit(30);
  }, [searchQueries.rer]);
  useEffect(() => {
    setTramwayLimit(30);
  }, [searchQueries.tramway]);
  useEffect(() => {
    setOtherLimit(30);
  }, [searchQueries.other]);

  // Categorize raw lines
  const categories = useMemo(() => {
    const lists = {
      metro: [] as Line[],
      rer: [] as Line[],
      tramway: [] as Line[],
      bus: [] as Line[],
      other: [] as Line[]
    };

    for (const line of cleanLinesData) {
      if (line.mode === 'metro') {
        lists.metro.push(line);
      } else if (line.mode === 'train') {
        if (isRerOrTransilien(line)) {
          lists.rer.push(line);
        } else {
          lists.other.push(line);
        }
      } else if (line.mode === 'tram') {
        lists.tramway.push(line);
      } else if (line.mode === 'other') {
        lists.other.push(line);
      } else if (line.mode === 'bus') {
        lists.bus.push(line);
      }
    }

    return lists;
  }, []);

  // Filter lists inside open accordions using query terms
  const filteredLists = useMemo(() => {
    const filterFn = (list: Line[], query: string) => {
      if (!query.trim()) return list;
      const q = query.toLowerCase().trim();
      return list.filter(line => {
        const termini = getTermini(line);
        return (
          line.shortName.toLowerCase().includes(q) ||
          line.name.toLowerCase().includes(q) ||
          line.operator.toLowerCase().includes(q) ||
          line.network.toLowerCase().includes(q) ||
          termini.t1.toLowerCase().includes(q) ||
          termini.t2.toLowerCase().includes(q)
        );
      });
    };

    return {
      metro: filterFn(categories.metro, searchQueries.metro),
      rer: filterFn(categories.rer, searchQueries.rer),
      tramway: filterFn(categories.tramway, searchQueries.tramway),
      bus: filterFn(categories.bus, searchQueries.bus),
      other: filterFn(categories.other, searchQueries.other)
    };
  }, [categories, searchQueries]);

  // History checked lines list
  const historyLines = useMemo(() => {
    return cleanLinesData.filter(line => riddenIds.has(line.id));
  }, [riddenIds]);

  // Alphanumeric sort for line numbers/shortNames
  const compareShortNames = (a: string, b: string) => {
    const aNum = parseInt(a, 10);
    const bNum = parseInt(b, 10);
    if (!isNaN(aNum) && !isNaN(bNum)) {
      return aNum - bNum;
    }
    return a.localeCompare(b);
  };

  // Helper to parse DD/MM/YYYY into timestamp
  const parseDateStr = (dateStr: string): number => {
    if (!dateStr) return 0;
    const [dd, mm, yyyy] = dateStr.split('/');
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd)).getTime();
  };

  // Flat sorted lists for Par date or Par numéro
  const sortedHistoryLines = useMemo(() => {
    const lines = [...historyLines];
    if (historySortCriteria === 'date') {
      return lines.sort((a, b) => parseDateStr(riddenDates[b.id]) - parseDateStr(riddenDates[a.id]));
    } else if (historySortCriteria === 'numero') {
      return lines.sort((a, b) => compareShortNames(a.shortName, b.shortName));
    }
    return lines;
  }, [historyLines, historySortCriteria, riddenDates]);

  // Grouped history lines by Category
  const groupedHistoryByCategory = useMemo(() => {
    const groups = {
      metro: [] as Line[],
      rer: [] as Line[],
      tramway: [] as Line[],
      bus: [] as Line[],
      other: [] as Line[]
    };
    for (const line of historyLines) {
      if (line.mode === 'metro') groups.metro.push(line);
      else if (line.mode === 'train') {
        if (isRerOrTransilien(line)) groups.rer.push(line);
        else groups.other.push(line);
      }
      else if (line.mode === 'tram') groups.tramway.push(line);
      else if (line.mode === 'bus') groups.bus.push(line);
      else groups.other.push(line);
    }
    // Sort lines inside each group by shortName
    Object.keys(groups).forEach(key => {
      groups[key as keyof typeof groups].sort((a, b) => compareShortNames(a.shortName, b.shortName));
    });
    return groups;
  }, [historyLines]);

  // Grouped history lines by Operator
  const groupedHistoryByOperator = useMemo(() => {
    const groups: Record<string, Line[]> = {};
    for (const line of historyLines) {
      const op = line.operator || 'Inconnu';
      if (!groups[op]) groups[op] = [];
      groups[op].push(line);
    }
    // Sort operator keys alphabetically and sort lines within each operator by shortName
    const sortedOps = Object.keys(groups).sort();
    const result: Record<string, Line[]> = {};
    for (const op of sortedOps) {
      result[op] = groups[op].sort((a, b) => compareShortNames(a.shortName, b.shortName));
    }
    return result;
  }, [historyLines]);


  // Generic Line Card renderer to match mockup specs
  const renderLineCard = (line: Line, showDate = false) => {
    const isRidden = riddenIds.has(line.id);
    const termini = getTermini(line);

    // Apply color styling to card with EXACTLY 70% opacity (b3 in hex format)
    const baseColor = line.color.startsWith('#') ? line.color : `#${line.color}`;
    const cardBgColor = `${baseColor}b3`; // 70% opacity color background

    const cardStyle = {
      backgroundColor: cardBgColor,
      borderColor: isRidden ? line.color : 'rgba(255, 255, 255, 0.15)'
    };

    return (
      <div 
        key={line.id} 
        onClick={() => setSelectedLine(line)}
        className="line-card"
        style={cardStyle}
      >
        {/* Badges: round for metro, rounded square for others */}
        <div 
          className={`line-badge ${line.mode}`}
          style={{ 
            backgroundColor: line.color,
            color: line.textColor
          }}
        >
          {line.shortName}
        </div>

        {/* Terminus and Operator subtexts (white text forced in CSS) */}
        <div className="line-info">
          <div className="terminus-text">{termini.t1}</div>
          {termini.t2 && <div className="terminus-text secondary">{termini.t2}</div>}
          <div className="card-footer-row flex justify-between items-center mt-1 select-none">
            <span className="operator-text">Opéré par : {line.operator}</span>
            {showDate && riddenDates[line.id] && (
              <span className="card-date-text text-[10px] text-white/75 font-medium ml-2 whitespace-nowrap">
                Ligne prise le {riddenDates[line.id]}
              </span>
            )}
          </div>
        </div>

        {/* Custom Green Checkbox square */}
        <div 
          onClick={(e) => toggleLine(line.id, e)}
          className={`mockup-checkbox ${isRidden ? 'checked' : ''}`}
        >
          {isRidden && <div className="checkbox-tick" />}
        </div>
      </div>
    );
  };

  return (
    <div className="app-container">
      {/* 1. TAB CONTENT: ACCUEIL */}
      {activeTab === 'accueil' && (
        <div className="tab-content">
          {/* Logo IDF centered at top with animated Gemini-like gradient glow */}
          <div className="idfm-logo-container">
            <div className="glow-blob glow-blue"></div>
            <div className="glow-blob glow-purple"></div>
            <div className="glow-blob glow-pink"></div>
            <img 
              src="/idfmLogo.png" 
              alt="IDF Mobilités" 
              className="idfm-logo" 
            />
          </div>

          {/* ACCORDION CATEGORIES */}
          <div className="accordions-list">
            {/* ACCORDION: METRO */}
            <div className="accordion-item">
              <button 
                onClick={() => toggleAccordion('metro')}
                className="accordion-header"
              >
                <span>METRO</span>
                <span className={`accordion-arrow ${openCategory === 'metro' ? 'open' : ''}`}>V</span>
              </button>
              
              {openCategory === 'metro' && (
                <div className="accordion-body">
                  <div className="accordion-search">
                    <Search className="accordion-search-icon" />
                    <input 
                      type="text" 
                      placeholder="Rechercher un bus..." 
                      className="accordion-search-input"
                      value={searchQueries.metro}
                      onChange={(e) => setSearchQueries(prev => ({ ...prev, metro: e.target.value }))}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  
                  {filteredLists.metro.slice(0, metroLimit).map(line => renderLineCard(line))}
                  
                  {filteredLists.metro.length > metroLimit && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); setMetroLimit(prev => prev + 30); }}
                      className="py-2.5 bg-white/5 border border-white/10 rounded-lg text-xs font-bold text-white text-center mt-2"
                    >
                      Afficher plus
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* ACCORDION: RER / TRAINS */}
            <div className="accordion-item">
              <button 
                onClick={() => toggleAccordion('rer')}
                className="accordion-header"
              >
                <span>RER</span>
                <span className={`accordion-arrow ${openCategory === 'rer' ? 'open' : ''}`}>V</span>
              </button>
              
              {openCategory === 'rer' && (
                <div className="accordion-body">
                  <div className="accordion-search">
                    <Search className="accordion-search-icon" />
                    <input 
                      type="text" 
                      placeholder="Rechercher un bus..." 
                      className="accordion-search-input"
                      value={searchQueries.rer}
                      onChange={(e) => setSearchQueries(prev => ({ ...prev, rer: e.target.value }))}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  
                  {filteredLists.rer.slice(0, rerLimit).map(line => renderLineCard(line))}
                  
                  {filteredLists.rer.length > rerLimit && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); setRerLimit(prev => prev + 30); }}
                      className="py-2.5 bg-white/5 border border-white/10 rounded-lg text-xs font-bold text-white text-center mt-2"
                    >
                      Afficher plus
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* ACCORDION: TRAMWAY */}
            <div className="accordion-item">
              <button 
                onClick={() => toggleAccordion('tramway')}
                className="accordion-header"
              >
                <span>TRAMWAY</span>
                <span className={`accordion-arrow ${openCategory === 'tramway' ? 'open' : ''}`}>V</span>
              </button>
              
              {openCategory === 'tramway' && (
                <div className="accordion-body">
                  <div className="accordion-search">
                    <Search className="accordion-search-icon" />
                    <input 
                      type="text" 
                      placeholder="Rechercher un bus..." 
                      className="accordion-search-input"
                      value={searchQueries.tramway}
                      onChange={(e) => setSearchQueries(prev => ({ ...prev, tramway: e.target.value }))}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  
                  {filteredLists.tramway.slice(0, tramwayLimit).map(line => renderLineCard(line))}
                  
                  {filteredLists.tramway.length > tramwayLimit && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); setTramwayLimit(prev => prev + 30); }}
                      className="py-2.5 bg-white/5 border border-white/10 rounded-lg text-xs font-bold text-white text-center mt-2"
                    >
                      Afficher plus
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* ACCORDION: BUS */}
            <div className="accordion-item">
              <button 
                onClick={() => toggleAccordion('bus')}
                className="accordion-header"
              >
                <span>BUS</span>
                <span className={`accordion-arrow ${openCategory === 'bus' ? 'open' : ''}`}>V</span>
              </button>
              
              {openCategory === 'bus' && (
                <div className="accordion-body">
                  <div className="accordion-search">
                    <Search className="accordion-search-icon" />
                    <input 
                      type="text" 
                      placeholder="Rechercher un bus..." 
                      className="accordion-search-input"
                      value={searchQueries.bus}
                      onChange={(e) => setSearchQueries(prev => ({ ...prev, bus: e.target.value }))}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  
                  {filteredLists.bus.slice(0, busLimit).map(line => renderLineCard(line))}
                  
                  {filteredLists.bus.length > busLimit && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); setBusLimit(prev => prev + 300); }}
                      className="py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white rounded-xl text-center transition-all mt-4"
                    >
                      Afficher plus (Affiché {busLimit} sur {filteredLists.bus.length})
                    </button>
                  )}


                </div>
              )}
            </div>

            {/* ACCORDION: AUTRE */}
            <div className="accordion-item">
              <button 
                onClick={() => toggleAccordion('other')}
                className="accordion-header"
              >
                <span>AUTRE</span>
                <span className={`accordion-arrow ${openCategory === 'other' ? 'open' : ''}`}>V</span>
              </button>
              
              {openCategory === 'other' && (
                <div className="accordion-body">
                  <div className="accordion-search">
                    <Search className="accordion-search-icon" />
                    <input 
                      type="text" 
                      placeholder="Rechercher une ligne..." 
                      className="accordion-search-input"
                      value={searchQueries.other}
                      onChange={(e) => setSearchQueries(prev => ({ ...prev, other: e.target.value }))}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  
                  {filteredLists.other.slice(0, otherLimit).map(line => renderLineCard(line))}
                  
                  {filteredLists.other.length > otherLimit && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); setOtherLimit(prev => prev + 30); }}
                      className="py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white rounded-xl text-center transition-all mt-4"
                    >
                      Afficher plus (Affiché {otherLimit} sur {filteredLists.other.length})
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. TAB CONTENT: CARTE */}
      {activeTab === 'carte' && (
        <div className="tab-content justify-center">
          <div className="construction-container">
            <AlertCircle className="w-16 h-16 text-accent animate-pulse" />
            <h2 className="construction-text">En construction</h2>
            <p className="text-xs text-slate-500 max-w-[240px]">
              La carte interactive d'Île-de-France Mobilités sera disponible dans une prochaine mise à jour.
            </p>
          </div>
        </div>
      )}

      {/* 3. TAB CONTENT: HISTORIQUE */}
      {activeTab === 'historique' && (
        <div className="tab-content">
          {/* Header with Centered HISTORIQUE title */}
          <div className="history-header select-none">
            <h1 className="history-main-title">HISTORIQUE</h1>
            
            {historyLines.length > 0 && (
              <div className="sort-container-row relative">
                <button 
                  onClick={() => setShowSortDropdown(prev => !prev)}
                  className="sort-btn-simple"
                >
                  TRIER
                </button>

                {showSortDropdown && (
                  <div className="sort-dropdown absolute right-0 mt-2 w-44 bg-[#00004c] border border-white/10 rounded-xl shadow-lg z-50 overflow-hidden py-1">
                    <button 
                      onClick={() => { setHistorySortCriteria('date'); setShowSortDropdown(false); }}
                      className={`sort-option w-full text-left px-4 py-2.5 text-xs text-white hover:bg-white/10 transition-colors flex items-center gap-2 ${historySortCriteria === 'date' ? 'font-bold bg-white/5' : ''}`}
                    >
                      📅 Par date
                    </button>
                    <button 
                      onClick={() => { setHistorySortCriteria('numero'); setShowSortDropdown(false); }}
                      className={`sort-option w-full text-left px-4 py-2.5 text-xs text-white hover:bg-white/10 transition-colors flex items-center gap-2 ${historySortCriteria === 'numero' ? 'font-bold bg-white/5' : ''}`}
                    >
                      🔢 Par numéro
                    </button>
                    <button 
                      onClick={() => { setHistorySortCriteria('categorie'); setShowSortDropdown(false); }}
                      className={`sort-option w-full text-left px-4 py-2.5 text-xs text-white hover:bg-white/10 transition-colors flex items-center gap-2 ${historySortCriteria === 'categorie' ? 'font-bold bg-white/5' : ''}`}
                    >
                      📁 Par catégorie
                    </button>
                    <button 
                      onClick={() => { setHistorySortCriteria('operateur'); setShowSortDropdown(false); }}
                      className={`sort-option w-full text-left px-4 py-2.5 text-xs text-white hover:bg-white/10 transition-colors flex items-center gap-2 ${historySortCriteria === 'operateur' ? 'font-bold bg-white/5' : ''}`}
                    >
                      🏢 Par opérateur
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {historyLines.length === 0 ? (
            <div className="history-empty border border-slate-200 bg-slate-50 rounded-xl mt-4">
              <Compass className="w-10 h-10 text-slate-400" />
              <h4 className="text-sm font-bold text-slate-700">Aucun transport visité</h4>
              <p className="text-xs text-slate-500 max-w-[220px]">
                Vous n'avez pas encore validé de lignes. Allez dans l'onglet Accueil pour cocher vos premiers trajets !
              </p>
            </div>
          ) : (
            <div className="mt-4">
              {/* Dynamic render area based on sorting criteria */}
              {historySortCriteria === 'date' && (
                <div className="space-y-2">
                  {sortedHistoryLines.map(line => renderLineCard(line, true))}
                </div>
              )}

              {historySortCriteria === 'numero' && (
                <div className="space-y-2">
                  {sortedHistoryLines.map(line => renderLineCard(line, false))}
                </div>
              )}

              {historySortCriteria === 'categorie' && (
                <div className="accordions-list">
                  {[
                    { key: 'metro', label: 'METRO', data: groupedHistoryByCategory.metro },
                    { key: 'rer', label: 'RER', data: groupedHistoryByCategory.rer },
                    { key: 'tramway', label: 'TRAMWAY', data: groupedHistoryByCategory.tramway },
                    { key: 'bus', label: 'BUS', data: groupedHistoryByCategory.bus },
                    { key: 'other', label: 'AUTRE', data: groupedHistoryByCategory.other }
                  ].map(cat => {
                    if (cat.data.length === 0) return null;
                    const isOpen = historyOpenCategory === cat.key;
                    return (
                      <div className="accordion-item" key={cat.key}>
                        <button 
                          onClick={() => setHistoryOpenCategory(isOpen ? null : cat.key)}
                          className="accordion-header"
                        >
                          <span className="truncate">{cat.label}</span>
                          <span className={`accordion-arrow ${isOpen ? 'open' : ''}`}>V</span>
                        </button>
                        {isOpen && (
                          <div className="accordion-body">
                            {cat.data.map(line => renderLineCard(line, false))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {historySortCriteria === 'operateur' && (
                <div className="accordions-list">
                  {Object.entries(groupedHistoryByOperator).map(([opName, lines]) => {
                    if (lines.length === 0) return null;
                    const isOpen = historyOpenOperator === opName;
                    return (
                      <div className="accordion-item" key={opName}>
                        <button 
                          onClick={() => setHistoryOpenOperator(isOpen ? null : opName)}
                          className="accordion-header"
                        >
                          <span className="truncate pr-4" style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {opName}
                          </span>
                          <span className={`accordion-arrow ${isOpen ? 'open' : ''}`}>V</span>
                        </button>
                        {isOpen && (
                          <div className="accordion-body">
                            {lines.map(line => renderLineCard(line, false))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* FLOATING GLASS NAVIGATION PILL */}
      <div className="nav-pill-container">
        <div className="nav-pill">
          {/* TAB BUTTON: ACCUEIL */}
          <button 
            onClick={() => setActiveTab('accueil')}
            className={`nav-pill-item ${activeTab === 'accueil' ? 'active' : ''}`}
          >
            <Diamond className="nav-icon fill-current" />
            <span>Accueil</span>
          </button>

          {/* TAB BUTTON: CARTE */}
          <button 
            onClick={() => setActiveTab('carte')}
            className={`nav-pill-item ${activeTab === 'carte' ? 'active' : ''}`}
          >
            <Circle className="nav-icon fill-current" />
            <span>Carte</span>
          </button>

          {/* TAB BUTTON: HISTORIQUE */}
          <button 
            onClick={() => setActiveTab('historique')}
            className={`nav-pill-item ${activeTab === 'historique' ? 'active' : ''}`}
          >
            <Triangle className="nav-icon fill-current" />
            <span>Historique</span>
          </button>
        </div>
      </div>

      {/* 4. DETAIL MODAL DIALOG POPUP */}
      {selectedLine && (
        <div className="modal-overlay" onClick={() => setSelectedLine(null)}>
          <div 
            className="modal-card" 
            style={{ 
              backgroundColor: selectedLine.color.startsWith('#') ? selectedLine.color : `#${selectedLine.color}`,
              borderColor: 'rgba(255, 255, 255, 0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button X top right */}
            <button className="close-x" onClick={() => setSelectedLine(null)}>
              X
            </button>

            {/* Left part: Gros badge & Opérateur */}
            <div className="modal-left">
              <div 
                className={`modal-badge ${selectedLine.mode}`}
                style={{ 
                  backgroundColor: selectedLine.color,
                  color: selectedLine.textColor
                }}
              >
                {selectedLine.shortName}
              </div>
              <div className="modal-operator">
                Opéré par : {selectedLine.operator}
              </div>
            </div>

            {/* Right part: Terminus & Date */}
            <div className="modal-right">
              <div className="modal-termini">
                <div className="modal-terminus">{getTermini(selectedLine).t1}</div>
                {getTermini(selectedLine).t2 && (
                  <div className="modal-terminus secondary mt-1.5">{getTermini(selectedLine).t2}</div>
                )}
              </div>
              
              {riddenDates[selectedLine.id] && (
                <div className="modal-date">
                  Ligne prise le {riddenDates[selectedLine.id]}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
