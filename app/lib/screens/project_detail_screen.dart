import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../models/project.dart';
import '../services/photo_service.dart';
import '../services/store.dart';
import '../theme/app_theme.dart';

/// Detalhe do projeto, com ficha da categoria e diário/timeline
/// (documento mestre, seções 3 e 3.2).
class ProjectDetailScreen extends StatefulWidget {
  final RevoraStore store;
  final Project project;

  const ProjectDetailScreen({
    super.key,
    required this.store,
    required this.project,
  });

  @override
  State<ProjectDetailScreen> createState() => _ProjectDetailScreenState();
}

class _ProjectDetailScreenState extends State<ProjectDetailScreen> {
  Project get _project {
    return widget.store.projects.firstWhere(
      (p) => p.id == widget.project.id,
      orElse: () => widget.project,
    );
  }

  String _dateLabel(DateTime date) {
    final day = date.day.toString().padLeft(2, '0');
    final month = date.month.toString().padLeft(2, '0');
    return '$day/$month/${date.year}';
  }

  Future<void> _delete() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Excluir projeto?'),
        content: const Text('Essa ação não pode ser desfeita.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancelar'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Excluir'),
          ),
        ],
      ),
    );
    if (confirm == true) {
      await widget.store.deleteProject(_project.id);
      if (mounted) Navigator.pop(context);
    }
  }

  Future<void> _showAddUpdate() async {
    final titleController = TextEditingController();
    final descriptionController = TextEditingController();
    final stepsController = TextEditingController();
    final problemsController = TextEditingController();
    final goalsController = TextEditingController();
    final formKey = GlobalKey<FormState>();
    // Foto da atualização (opcional): caminho local já copiado para a
    // pasta de documentos do app (ver PhotoService).
    String? updatePhotoPath;

    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (context) => Padding(
        padding: EdgeInsets.only(
          left: 16,
          right: 16,
          top: 16,
          bottom: MediaQuery.of(context).viewInsets.bottom + 16,
        ),
        child: Form(
          key: formKey,
          child: SingleChildScrollView(
            child: StatefulBuilder(
              builder: (context, setSheetState) => Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Nova atualização do diário',
                    style:
                        TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 12),
                TextFormField(
                  controller: titleController,
                  decoration:
                      const InputDecoration(labelText: 'Título *'),
                  validator: (v) => (v == null || v.trim().isEmpty)
                      ? 'Informe o título'
                      : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: descriptionController,
                  decoration:
                      const InputDecoration(labelText: 'Descrição *'),
                  maxLines: 3,
                  validator: (v) => (v == null || v.trim().isEmpty)
                      ? 'Informe a descrição'
                      : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: stepsController,
                  decoration: const InputDecoration(
                      labelText: 'Etapas concluídas'),
                  maxLines: 2,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: problemsController,
                  decoration: const InputDecoration(
                      labelText: 'Problemas encontrados'),
                  maxLines: 2,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: goalsController,
                  decoration: const InputDecoration(
                      labelText: 'Próximos objetivos'),
                  maxLines: 2,
                ),
                const SizedBox(height: 12),
                const Text('Foto (opcional)',
                    style: TextStyle(fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                if (updatePhotoPath != null)
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.file(
                      File(updatePhotoPath!),
                      height: 160,
                      width: double.infinity,
                      fit: BoxFit.cover,
                    ),
                  ),
                if (updatePhotoPath != null) const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final path =
                              await PhotoService.pickAndSaveImage(
                                  ImageSource.gallery);
                          if (path != null) {
                            setSheetState(() => updatePhotoPath = path);
                          }
                        },
                        icon: const Icon(Icons.photo_library, size: 18),
                        label: const Text('Galeria'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final path =
                              await PhotoService.pickAndSaveImage(
                                  ImageSource.camera);
                          if (path != null) {
                            setSheetState(() => updatePhotoPath = path);
                          }
                        },
                        icon: const Icon(Icons.photo_camera, size: 18),
                        label: const Text('Câmera'),
                      ),
                    ),
                  ],
                ),
                if (updatePhotoPath != null)
                  TextButton.icon(
                    onPressed: () =>
                        setSheetState(() => updatePhotoPath = null),
                    icon: const Icon(Icons.delete_outline, size: 18),
                    label: const Text('Remover foto'),
                  ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () {
                      if (formKey.currentState!.validate()) {
                        Navigator.pop(context, true);
                      }
                    },
                    child: const Text('Publicar atualização'),
                  ),
                ),
              ],
              ),
            ),
          ),
        ),
      ),
    );

    if (saved == true) {
      await widget.store.addUpdate(
        _project.id,
        ProjectUpdate(
          id: 'u-${DateTime.now().millisecondsSinceEpoch}',
          title: titleController.text.trim(),
          description: descriptionController.text.trim(),
          completedSteps: stepsController.text.trim(),
          problems: problemsController.text.trim(),
          nextGoals: goalsController.text.trim(),
          date: DateTime.now(),
          photoPath: updatePhotoPath ?? '',
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.store,
      builder: (context, _) {
        final current = _project;
        final sorted = [...current.updates]
          ..sort((a, b) => b.date.compareTo(a.date));
        return Scaffold(
          appBar: AppBar(
            title: Text(current.title),
            actions: [
              IconButton(
                icon: Icon(
                  current.liked ? Icons.favorite : Icons.favorite_border,
                  color: current.liked ? Colors.redAccent : null,
                ),
                onPressed: () => widget.store.toggleLike(current.id),
              ),
              IconButton(
                icon: Icon(
                  current.saved ? Icons.bookmark : Icons.bookmark_border,
                ),
                onPressed: () => widget.store.toggleSave(current.id),
              ),
              if (!current.isExample)
                IconButton(
                  icon: const Icon(Icons.delete_outline),
                  onPressed: _delete,
                ),
            ],
          ),
          floatingActionButton: FloatingActionButton.extended(
            onPressed: _showAddUpdate,
            icon: const Icon(Icons.add),
            label: const Text('Atualização'),
          ),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // Foto de capa (se houver e o arquivo ainda existir).
              if (PhotoService.fileExists(current.coverImagePath)) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.file(
                    File(current.coverImagePath),
                    height: 200,
                    width: double.infinity,
                    fit: BoxFit.cover,
                  ),
                ),
                const SizedBox(height: 12),
              ],
              if (current.isExample)
                Container(
                  padding: const EdgeInsets.all(10),
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: AppTheme.surfaceLight,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text(
                    'Projeto de exemplo — criado pelo REVORA para mostrar '
                    'como funciona. Você pode criar os seus na aba Criar.',
                    style: TextStyle(color: AppTheme.textSecondary),
                  ),
                ),
              Row(
                children: [
                  Chip(label: Text(current.category.label)),
                  const SizedBox(width: 8),
                  Chip(label: Text(current.status.label)),
                  const SizedBox(width: 8),
                  Chip(label: Text(current.visibility.label)),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                current.description,
                style: const TextStyle(fontSize: 16),
              ),
              const SizedBox(height: 8),
              Text(
                'Por ${current.ownerName} • criado em '
                '${_dateLabel(current.createdAt)} • ${current.likes} curtidas',
                style: const TextStyle(color: AppTheme.textSecondary),
              ),
              if (current.subcategory.isNotEmpty) ...[
                const SizedBox(height: 12),
                _infoRow('Subcategoria', current.subcategory),
              ],
              if (current.automotiveData != null) ...[
                const SizedBox(height: 20),
                const Text('Ficha do veículo',
                    style:
                        TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                _infoRow('Veículo', current.automotiveData!.vehicle),
                _infoRow('Motor', current.automotiveData!.engine),
                _infoRow('Potência', current.automotiveData!.power),
                _infoRow('Torque', current.automotiveData!.torque),
                if (current.automotiveData!.modifications.isNotEmpty)
                  _infoRow('Modificações',
                      current.automotiveData!.modifications.join(', ')),
              ],
              if (current.inGameCarData != null) ...[
                const SizedBox(height: 20),
                const Text('Ficha do carro no jogo',
                    style:
                        TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                _infoRow('Jogo', current.inGameCarData!.gameName),
                _infoRow('Carro', current.inGameCarData!.car),
                _infoRow('Build / Tunagem', current.inGameCarData!.build),
                _infoRow('Design / Livery', current.inGameCarData!.design),
                _infoRow('Código do tune', current.inGameCarData!.tuneCode),
                _infoRow(
                    'Código do design', current.inGameCarData!.designCode),
              ],
              const SizedBox(height: 24),
              const Text('Diário do projeto',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 4),
              const Text(
                'A linha do tempo do processo, não só o resultado.',
                style: TextStyle(color: AppTheme.textSecondary),
              ),
              const SizedBox(height: 12),
              if (sorted.isEmpty)
                const Text('Nenhuma atualização ainda. Seja o primeiro a '
                    'registrar o processo.'),
              ...sorted.map((update) => Card(
                    margin: const EdgeInsets.only(bottom: 12),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(update.title,
                                    style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold)),
                              ),
                              Text(_dateLabel(update.date),
                                  style: const TextStyle(
                                      color: AppTheme.textSecondary,
                                      fontSize: 12)),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(update.description),
                          if (PhotoService.fileExists(update.photoPath)) ...[
                            const SizedBox(height: 10),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(12),
                              child: Image.file(
                                File(update.photoPath),
                                height: 160,
                                width: double.infinity,
                                fit: BoxFit.cover,
                              ),
                            ),
                          ],
                          if (update.completedSteps.isNotEmpty)
                            _diaryLine('Etapas concluídas',
                                update.completedSteps),
                          if (update.problems.isNotEmpty)
                            _diaryLine(
                                'Problemas', update.problems),
                          if (update.nextGoals.isNotEmpty)
                            _diaryLine('Próximos objetivos',
                                update.nextGoals),
                        ],
                      ),
                    ),
                  )),
              const SizedBox(height: 80),
            ],
          ),
        );
      },
    );
  }

  Widget _infoRow(String label, String value) {
    if (value.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(label,
                style: const TextStyle(color: AppTheme.textSecondary)),
          ),
          Expanded(
              child: Text(value,
                  style: const TextStyle(fontWeight: FontWeight.w600))),
        ],
      ),
    );
  }

  Widget _diaryLine(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Text.rich(
        TextSpan(
          children: [
            TextSpan(
                text: '$label: ',
                style: const TextStyle(fontWeight: FontWeight.bold)),
            TextSpan(text: value),
          ],
        ),
      ),
    );
  }
}
