const fs = require('fs');
const path = require('path');
const {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} = require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/docx');

const outDir = 'C:/Users/OMEN/Documents/Codex/2026-12-07/ne/outputs';
const shotDir = outDir;
const outputPath = path.join(outDir, 'Informe_persistencia_EcoReporte.docx');

const navy = '2F1A4A';
const gray = '586174';
const light = 'F4F1F8';
const border = { style: BorderStyle.SINGLE, size: 4, color: 'DDD7E7' };
const noBorders = { top: {style:BorderStyle.NONE,color:'FFFFFF',size:0}, bottom:{style:BorderStyle.NONE,color:'FFFFFF',size:0}, left:{style:BorderStyle.NONE,color:'FFFFFF',size:0}, right:{style:BorderStyle.NONE,color:'FFFFFF',size:0}, insideH:{style:BorderStyle.NONE,color:'FFFFFF',size:0}, insideV:{style:BorderStyle.NONE,color:'FFFFFF',size:0} };

const para = (text, opts={}) => new Paragraph({
  spacing: { after: opts.after ?? 70, before: opts.before ?? 0, line: 235 },
  alignment: opts.alignment,
  keepNext: opts.keepNext,
  children: [new TextRun({ text, font: 'Arial', size: opts.size ?? 19, color: opts.color ?? '263142', bold: opts.bold ?? false, italics: opts.italics ?? false })],
});
const heading = (text, level=HeadingLevel.HEADING_1) => new Paragraph({
  heading: level,
  keepNext: true,
  spacing: { before: level === HeadingLevel.HEADING_1 ? 150 : 95, after: 55 },
  children: [new TextRun({ text, font: 'Arial', size: level === HeadingLevel.HEADING_1 ? 24 : 21, bold: true, color: navy })],
});
const cell = (children, width, opts={}) => new TableCell({
  width: { size: width, type: WidthType.DXA },
  margins: { top: 70, bottom: 70, left: 70, right: 70 },
  borders: opts.borders ?? noBorders,
  shading: opts.fill ? { fill: opts.fill, type: ShadingType.CLEAR } : undefined,
  verticalAlign: 'center',
  children: Array.isArray(children) ? children : [children],
});

const codeLines = [
  "await db.runAsync(",
  "  'INSERT INTO reportes (titulo, categoria, barrio, creado_en) VALUES (?, ?, ?, ?)',",
  '  reporte.titulo.trim(), reporte.categoria,',
  '  reporte.barrio.trim(), new Date().toISOString()',
  ');',
].map(line => new Paragraph({ spacing:{after:0,line:210}, shading:{fill:'F4F1F8',type:ShadingType.CLEAR}, indent:{left:100}, children:[new TextRun({text:line,font:'Consolas',size:16,color:'2F1A4A'})] }));

const screenshotTable = new Table({
  width: { size: 10800, type: WidthType.DXA },
  columnWidths: [3600,3600,3600],
  borders: noBorders,
  rows: [new TableRow({ children: [
    ['perfil-guardado.jpg','1. Perfil guardado'],
    ['reportes-lista.jpg','2. Lista de reportes'],
    ['persistencia-reapertura.jpg','3. Tras recargar la app*'],
  ].map(([file,caption]) => {
    const img = fs.readFileSync(path.join(shotDir,file));
    return cell([
      new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:25},children:[new ImageRun({data:img,type:'jpg',transformation:{width:220,height:201}})]}),
      new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:0},children:[new TextRun({text:caption,font:'Arial',size:15,bold:true,color:navy})]}),
    ],3600);
  })})],
});

const headerRow = new TableRow({ tableHeader:true, children:[
  ['N.º',680],['Prompt que escribiste',2750],['Qué respondió la IA (resumen)',3300],['Qué verificaste o cambiaste',4070],
].map(([t,w])=>cell(new Paragraph({spacing:{after:0},children:[new TextRun({text:t,font:'Arial',size:15,bold:true,color:'FFFFFF'})]}),w,{fill:navy,borders:{top:border,bottom:border,left:border,right:border}})) });

const traceRows = [
  ['1','“Necesito hacer cambios en mi proyecto sobre persistencia de datos”.','Revisó el proyecto y encontró AsyncStorage para el perfil y SQLite para los reportes.','Compartí el proyecto y luego precisé la consigna de clase.'],
  ['2','“¿Qué tengo que hacer?” (incluí el reto de la Parte A).','Explicó las dos opciones y recomendó el filtro por categoría.','Seguí la opción de filtro y pedí que se hiciera paso a paso.'],
  ['3','“Iniciemos; realiza esos cambios uno por uno y me dices qué cambios hiciste”.','Añadió la consulta parametrizada, el selector y la documentación del código.','Pedí que se completara lo faltante y revisé el resumen de archivos.'],
  ['4','“Realiza todos los cambios faltantes”.','Ajustó TypeScript para excluir la carpeta de ejemplo y ejecutó lint y compilación de tipos.','Los tres chequeos terminaron sin errores tras el ajuste.'],
  ['5','Compartí las Partes B y C del informe.','Preparó el informe, las referencias, la tabla y capturas de demostración.','Se comprobó la recuperación del perfil y dos reportes después de recargar la app web.'],
];
const traceTable = new Table({
  width:{size:10800,type:WidthType.DXA}, columnWidths:[680,2750,3300,4070], borders:{top:border,bottom:border,left:border,right:border,insideH:border,insideV:border},
  rows:[headerRow,...traceRows.map((row,i)=>new TableRow({children:row.map((t,j)=>cell(new Paragraph({spacing:{after:0,line:205},children:[new TextRun({text:t,font:'Arial',size:14,color:'263142'})]}),[680,2750,3300,4070][j],{fill:i%2?'FFFFFF':light,borders:{top:border,bottom:border,left:border,right:border}}))}))],
});

const doc = new Document({
  creator:'EcoReporte',
  title:'Informe breve de persistencia de datos en EcoReporte',
  subject:'Persistencia local, SQLite, uso de IA y trazabilidad',
  styles:{
    default:{document:{run:{font:'Arial',size:19,color:'263142'},paragraph:{spacing:{after:70,line:235}}},heading1:{run:{font:'Arial',size:24,bold:true,color:navy},paragraph:{spacing:{before:150,after:55},keepNext:true}},heading2:{run:{font:'Arial',size:21,bold:true,color:navy},paragraph:{spacing:{before:95,after:55},keepNext:true}}},
  },
  sections:[{properties:{page:{size:{width:12240,height:15840},margin:{top:570,right:720,bottom:570,left:720}}},children:[
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:35},children:[new TextRun({text:'INFORME BREVE · PERSISTENCIA DE DATOS',font:'Arial',size:29,bold:true,color:navy})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:80},children:[new TextRun({text:'EcoReporte · Nombre: ____________________   Curso: ____________________',font:'Arial',size:17,color:gray})]}),
    heading('1. Datos, almacenamiento y elección'),
    para('EcoReporte guarda el perfil (nombre, barrio y correo) en AsyncStorage como un objeto JSON bajo la clave @ecoreporte/perfil. Es un dato pequeño que se recupera completo, por eso encaja con el almacenamiento asíncrono de pares clave–valor. Los reportes (título, categoría, barrio, estado y fecha) se guardan en la base local ecoreporte.db, en la tabla reportes de SQLite. SQLite permite consultar registros con SQL; por eso el nuevo filtro busca una categoría con WHERE categoria = ?. Ambos mecanismos mantienen los datos en este dispositivo entre aperturas; no sincronizan ni publican información en un servidor (Expo, 2026; React Native Async Storage, s. f.).',{after:55}),
    heading('2. Fragmento de guardado: crear reporte'),
    new Table({width:{size:10800,type:WidthType.DXA},columnWidths:[10800],borders:noBorders,rows:[new TableRow({children:[cell(codeLines,10800,{fill:'F4F1F8'})]})]}),
    para('Línea 1 inicia una operación asíncrona en la conexión SQLite. Línea 2 ejecuta INSERT y define cuatro columnas con marcadores ?. Línea 3 asigna título limpio y categoría a los dos primeros marcadores. Línea 4 asigna barrio limpio y fecha ISO a los dos restantes. Línea 5 cierra y espera la operación. `runAsync` enlaza los valores por separado; el reporte queda escrito en la base local y puede listarse al volver a abrir la app.',{after:35}),
    heading('3. Utilidad local en Cuenca'),
    para('Una app comunitaria puede registrar incidencias de basura, agua, aire o ruido mientras la persona recorre su barrio, incluso si en ese momento no tiene conexión. SQLite conserva los reportes y el filtro ayuda a localizar, por ejemplo, los avisos de agua. Esto puede apoyar la organización personal y una futura comunicación ciudadana: el GAD Municipal de Cuenca publica información sobre informes de monitoreo y gestión ambiental (GAD Municipal de Cuenca, s. f.). EcoReporte, en su estado actual, guarda los avisos solo en el dispositivo; no los remite al Municipio ni reemplaza sus canales oficiales.',{after:45}),
    heading('4. Evidencia visual'),
    screenshotTable,
    para('* La tercera captura se obtuvo tras recargar la app web de demostración; el perfil y los dos reportes aparecieron de nuevo. Los datos de ejemplo son ficticios.',{size:15,color:gray,after:0}),
    new Paragraph({children:[new TextRun({text:'Parte C · Uso de IA',font:'Arial',size:25,bold:true,color:navy}),new TextRun({text:'',font:'Arial',size:1})],pageBreakBefore:true,spacing:{after:100}}),
    heading('Declaración de IA',HeadingLevel.HEADING_2),
    para('Se utilizó OpenAI Codex (ChatGPT) para revisar la persistencia existente, implementar y explicar el filtro SQLite, preparar este borrador y organizar la evidencia. El estudiante aportó el proyecto y la consigna, eligió avanzar con el filtro recomendado y solicitó los cambios por etapas. Antes de entregar, debe revisar el texto, las capturas y las referencias, y confirmar que representan su trabajo y el funcionamiento observado.',{after:90}),
    heading('Tabla de trazabilidad',HeadingLevel.HEADING_2),
    traceTable,
    heading('Referencias (APA 7)',HeadingLevel.HEADING_2),
    para('Expo. (2026, 3 de noviembre). SQLite (Expo SDK 58). Expo Documentation. https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/',{size:16,after:35}),
    para('GAD Municipal de Cuenca. (s. f.). Informes de monitoreo. https://www.cuenca.gob.ec/content/informes-de-monitoreo',{size:16,after:35}),
    para('React Native Async Storage. (s. f.). Usage. https://react-native-async-storage.github.io/2.0/Usage/',{size:16,after:0}),
  ]}],
});

Packer.toBuffer(doc).then(buffer=>{
  fs.mkdirSync(outDir,{recursive:true});
  fs.writeFileSync(outputPath,buffer);
  console.log(outputPath);
});
