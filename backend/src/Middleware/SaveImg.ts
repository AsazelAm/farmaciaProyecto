import fs from 'fs';
import path from 'path';
import sharp from 'sharp'; 

const IMG_UPLOAD_PREFIX = 'Uploads/img/';

/**
 * Elimina el archivo de la imagen anterior después de guardar la nueva.
 * Solo toca archivos creados por `uploadImageGlobal`; ignora imágenes por
 * defecto, rutas ajenas y el caso de que la "nueva" ruta sea la misma.
 */
export async function deletePreviousImage(rutaAnterior?: string | null, rutaNueva?: string | null): Promise<void> {
  if (!rutaAnterior) return;

  const anterior = String(rutaAnterior).replace(/\\/g, '/').trim().replace(/^\.\//, '');
  const nueva = rutaNueva ? String(rutaNueva).replace(/\\/g, '/').trim().replace(/^\.\//, '') : '';

  if (anterior === nueva) return;

  // Defaults tipo "Uploads/sinIMG" o rutas legacy nunca se borran.
  if (!anterior.toLowerCase().startsWith(IMG_UPLOAD_PREFIX.toLowerCase())) return;

  const root = path.resolve(process.cwd(), IMG_UPLOAD_PREFIX);
  const archivo = path.resolve(root, anterior.slice(IMG_UPLOAD_PREFIX.length));

  // Evita path traversal: solo se permite salir de Uploads/img hacia adentro.
  if (archivo !== root && !archivo.startsWith(root + path.sep)) return;

  try {
    await fs.promises.unlink(archivo);
    // Cada subida genera una carpeta propia; se limpia si ya quedó vacía.
    try {
      await fs.promises.rmdir(path.dirname(archivo));
    } catch {
      // Carpeta no vacía o ya eliminada: no cambia el resultado.
    }
  } catch (error: any) {
    if (error?.code !== 'ENOENT') {
      console.warn('No se pudo eliminar la imagen anterior:', archivo, error);
    }
  }
}

export async function uploadImageGlobal(file: Express.Multer.File,id: string,fecha: string,ruta: string) {
  const folderPath = `./Uploads/img/${ruta}/${id}-${fecha}`;

  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }

  const allowedExtensions = ['.jpg', '.jpeg', '.png'];
  const extension = path.extname(file.originalname).toLowerCase();

  if (!allowedExtensions.includes(extension)) {
    throw new Error(`Formato inválido para ${file.originalname}. Solo JPG, JPEG y PNG permitidos.`);
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error(`La imagen ${file.originalname} debe pesar máximo 5MB`);
  }

  // Siempre será WEBP
  const fileName = `${id}-${fecha}.webp`;
  const savePath = path.join(folderPath, fileName);

  try {
    // Convertir y optimizar como WebP
    await sharp(file.buffer)
      .webp({
        quality: 70,        // calidad (ajustable)
        effort: 6           // nivel de compresión (0–6, más alto = más lento pero mejor)
      })
      .toFile(savePath);

    return savePath;
  } catch (error) {
    console.error('Error al convertir imagen a WebP:', error);
    throw new Error('Error al convertir imagen a WebP.');
  }
}


