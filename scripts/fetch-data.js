import fs from 'fs';
import path from 'path';

async function fetchData() {
  console.log("Fetching lines data from Île-de-France Mobilités API...");
  try {
    const response = await fetch("https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/referentiel-des-lignes/exports/json");
    if (!response.ok) {
      throw new Error(`Failed to fetch dataset. Status: ${response.status}`);
    }

    const rawLines = await response.json();
    console.log(`Successfully fetched ${rawLines.length} lines. Processing...`);

    // We will clean and format the lines.
    // Filter only active lines and map to a smaller payload
    const processedLines = [];
    const seenIds = new Set();

    for (const raw of rawLines) {
      if (raw.status !== 'active') continue;
      
      const id = raw.id_line;
      if (!id) continue;
      
      // Deduplicate by line ID
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      // Map transport modes into normalized categories
      let category = 'other';
      const mode = (raw.transportmode || '').toLowerCase();
      const name = raw.name_line || raw.shortname_line || '';
      
      if (mode === 'metro') {
        category = 'metro';
      } else if (mode === 'rail') {
        category = 'train';
      } else if (mode === 'tram') {
        category = 'tram';
      } else if (mode === 'bus') {
        category = 'bus';
      } else if (mode === 'funicular' || mode === 'cableway') {
        category = 'other';
      }

      // Format line name for train (e.g. RER A, Transilien J)
      let displayName = name;
      let displayGroup = raw.shortname_groupoflines || raw.networkname || '';

      if (category === 'train') {
        // If it's a RER (like A, B, C, D, E) or Transilien (like H, J, K, L, N, P, R, U)
        // Clean display names
        if (displayGroup.startsWith('RER ')) {
          displayName = displayGroup; // "RER A", "RER B", etc.
        } else if (displayGroup.startsWith('Transilien ')) {
          displayName = displayGroup; // "Transilien J", "Transilien H", etc.
        } else {
          displayName = raw.shortname_line || name;
        }
      }

      // Ensure color and textColor exist
      let color = raw.colourweb_hexa || '7a7a7a';
      let textColor = raw.textcolourweb_hexa || 'ffffff';

      // Fix color format (ensure it starts with # if needed, but in our app we'll handle it or store hex directly)
      // Normalize hex code
      color = color.trim().replace(/^#/, '');
      textColor = textColor.trim().replace(/^#/, '');

      processedLines.push({
        id,
        name: displayName,
        shortName: raw.shortname_line || name,
        mode: category,
        submode: raw.transportsubmode || '',
        color: `#${color}`,
        textColor: `#${textColor}`,
        operator: raw.operatorname || 'Inconnu',
        network: raw.networkname || 'Inconnu',
        group: displayGroup
      });
    }

    // Sort the lines: Metro first, then Train, then Tram, then Bus, then Other
    // Within each, sort by name (numerical sorting when possible)
    const modePriority = { 'metro': 1, 'train': 2, 'tram': 3, 'bus': 4, 'other': 5 };
    
    processedLines.sort((a, b) => {
      if (modePriority[a.mode] !== modePriority[b.mode]) {
        return modePriority[a.mode] - modePriority[b.mode];
      }
      
      // Numerical sort if names are numbers, else alphabetical
      const aNum = parseInt(a.shortName, 10);
      const bNum = parseInt(b.shortName, 10);
      
      if (!isNaN(aNum) && !isNaN(bNum)) {
        return aNum - bNum;
      }
      
      return a.shortName.localeCompare(b.shortName, 'fr', { numeric: true });
    });

    console.log(`Processed ${processedLines.length} active lines.`);
    console.log(`- Métros : ${processedLines.filter(l => l.mode === 'metro').length}`);
    console.log(`- RER/Trains : ${processedLines.filter(l => l.mode === 'train').length}`);
    console.log(`- Tramways : ${processedLines.filter(l => l.mode === 'tram').length}`);
    console.log(`- Bus : ${processedLines.filter(l => l.mode === 'bus').length}`);
    console.log(`- Autres (Funiculaire, etc.) : ${processedLines.filter(l => l.mode === 'other').length}`);

    // Create target dir if not exists
    const targetDir = path.join(process.cwd(), 'src', 'data');
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const outputPath = path.join(targetDir, 'lines.json');
    fs.writeFileSync(outputPath, JSON.stringify(processedLines, null, 2));
    console.log(`Data successfully written to ${outputPath}`);

  } catch (error) {
    console.error("Error fetching or processing lines:", error);
    process.exit(1);
  }
}

fetchData();
