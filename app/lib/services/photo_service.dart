import 'dart:io';

import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';

/// Upload de fotos local (MVP, sem Firebase ainda).
///
/// A foto escolhida na galeria ou na câmera é COPIADA para a pasta de
/// documentos do app (`revora_photos/`), porque o arquivo original
/// pode sumir (galeria limpa, foto temporária da câmera). O caminho
/// local copiado é o que fica salvo no [Project.coverImagePath] ou no
/// [ProjectUpdate.photoPath] e, portanto, sobrevive a fechar e reabrir
/// o app. Quando chegar o Firebase Storage, este serviço é o ponto a
/// trocar: em vez de copiar para o disco, envia para o Storage e
/// guarda a URL.
class PhotoService {
  static final _picker = ImagePicker();

  /// Escolhe uma foto ([ImageSource.gallery] ou [ImageSource.camera]),
  /// copia para a pasta de documentos do app e devolve o caminho
  /// local. Devolve null se o usuário cancelar.
  static Future<String?> pickAndSaveImage(ImageSource source) async {
    final picked = await _picker.pickImage(
      source: source,
      // Limita o tamanho para não encher o celular com fotos gigantes.
      maxWidth: 1600,
      imageQuality: 85,
    );
    if (picked == null) return null;
    final dir = await getApplicationDocumentsDirectory();
    final photosDir = Directory('${dir.path}/revora_photos');
    if (!await photosDir.exists()) {
      await photosDir.create(recursive: true);
    }
    final fileName =
        '${DateTime.now().millisecondsSinceEpoch}_${picked.name}';
    final saved = await File(picked.path).copy('${photosDir.path}/$fileName');
    return saved.path;
  }

  /// A foto guardada ainda existe no disco? (O usuário pode apagar
  /// arquivos do app; nesse caso a UI mostra o placeholder.)
  static bool fileExists(String? path) {
    if (path == null || path.isEmpty) return false;
    return File(path).existsSync();
  }
}
