// Templates are lists of text. Applying one creates new trip tasks, never shared references.
export const maxTemplateTasks = 100;
export const maxTaskLength = 160;
const presets = [
  {
    id: 'preset-beach',
    name: ['Viaje a la playa', 'Beach trip'],
    tasks: [
      ['Traje de baño', 'Swimwear'],
      ['Protector solar', 'Sunscreen'],
      ['Sandalias para la playa', 'Beach sandals'],
      ['Toalla liviana', 'Lightweight towel'],
      ['Bolsa para ropa mojada', 'Bag for wet clothes'],
      ['Gorra o sombrero', 'Cap or sun hat'],
      ['Protección impermeable para el celular', 'Waterproof phone pouch'],
    ],
  },
  {
    id: 'preset-hike',
    name: ['Día de senderismo', 'Hiking day'],
    tasks: [
      ['Calzado con buen agarre', 'Shoes with good grip'],
      ['Agua para la ruta', 'Water for the hike'],
      ['Mapa de la ruta sin conexión', 'Offline trail map'],
      ['Capa impermeable liviana', 'Lightweight waterproof layer'],
      ['Linterna frontal', 'Headlamp'],
      ['Merienda para la caminata', 'Trail snack'],
    ],
  },
  {
    id: 'preset-city',
    name: ['Fin de semana en la ciudad', 'City weekend'],
    tasks: [
      ['Calzado cómodo para caminar', 'Comfortable walking shoes'],
      ['Mapa de la ciudad sin conexión', 'Offline city map'],
      ['Entradas y horarios de las actividades', 'Tickets and opening hours for activities'],
      ['Bolso pequeño para las salidas', 'Small day bag'],
      ['Batería portátil', 'Power bank'],
    ],
  },
];

export function presetTemplates(language) {
  const i = language === 'en' ? 1 : 0;
  return presets.map(t => ({id:t.id, name:t.name[i], tasks:t.tasks.map(x => x[i]), preset:true}));
}

export const taskKey = value => value.trim().normalize('NFC').toLowerCase();

export function cleanTasks(lines) {
  const unique = new Map();
  for (const line of lines) {
    const value = line.trim();
    if (value && !unique.has(taskKey(value))) unique.set(taskKey(value), value);
  }
  return [...unique.values()];
}

export function copyTemplateTasks(template, existing, makeId) {
  const taken = new Set(existing.map(taskKey));
  const added = [];
  for (const title of cleanTasks(template.tasks)) {
    const key = taskKey(title);
    if (taken.has(key)) continue;
    taken.add(key);
    added.push({id: 'c:' + makeId(), title, person: '', legs: []});
  }
  return added;
}
