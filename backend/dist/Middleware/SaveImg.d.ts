/**
 * Elimina el archivo de la imagen anterior después de guardar la nueva.
 * Solo toca archivos creados por `uploadImageGlobal`; ignora imágenes por
 * defecto, rutas ajenas y el caso de que la "nueva" ruta sea la misma.
 */
export declare function deletePreviousImage(rutaAnterior?: string | null, rutaNueva?: string | null): Promise<void>;
export declare function uploadImageGlobal(file: Express.Multer.File, id: string, fecha: string, ruta: string): Promise<string>;
