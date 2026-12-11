import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../models/project.dart';
import '../services/photo_service.dart';
import '../services/store.dart';

/// Criar — a área de criação começa perguntando qual tipo de projeto
/// será publicado (documento mestre, seção 14), depois mostra o
/// formulário com os campos da categoria escolhida.
class CreateProjectScreen extends StatefulWidget {
  final RevoraStore store;
  final VoidCallback onCreated;

  const CreateProjectScreen({
    super.key,
    required this.store,
    required this.onCreated,
  });

  @override
  State<CreateProjectScreen> createState() => _CreateProjectScreenState();
}

class _CreateProjectScreenState extends State<CreateProjectScreen> {
  ProjectCategory? _category;
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _descriptionController = TextEditingController();
  // Subcategoria (decisão 2026-12-10): lista pré-definida + "Outro
  // (digitar)" para digitar uma subcategoria própria. Continua
  // opcional: sem escolha, salva vazia.
  static const _subcategoryOptions = [
    'JDM',
    'Stance',
    'Drift',
    'Drag',
    'Rally',
    'Track / Time Attack',
    'Restomod',
    'Clássico',
    'Off-road',
    'Outro (digitar)',
  ];
  static const _customSubcategoryOption = 'Outro (digitar)';
  String? _selectedSubcategory;
  final _customSubcategoryController = TextEditingController();
  ProjectStatus _status = ProjectStatus.ideia;
  ProjectVisibility _visibility = ProjectVisibility.privado;
  // Foto de capa (opcional): caminho local da foto já copiada para a
  // pasta de documentos do app (ver PhotoService). Null = sem foto.
  String? _coverImagePath;

  Future<void> _pickCover(ImageSource source) async {
    final path = await PhotoService.pickAndSaveImage(source);
    if (path != null && mounted) {
      setState(() => _coverImagePath = path);
    }
  }

  /// Subcategoria a salvar: se escolheu "Outro (digitar)", vale o
  /// texto digitado (e não a palavra "Outro"); senão, a opção
  /// escolhida; sem escolha, vazia.
  String get _resolvedSubcategory {
    if (_selectedSubcategory == _customSubcategoryOption) {
      return _customSubcategoryController.text.trim();
    }
    return _selectedSubcategory ?? '';
  }

  // Automotivo
  final _vehicleController = TextEditingController();
  final _engineController = TextEditingController();
  final _powerController = TextEditingController();
  final _torqueController = TextEditingController();
  final _modificationsController = TextEditingController();

  // Carros em jogos
  final _gameNameController = TextEditingController();
  final _inGameCarController = TextEditingController();
  final _buildController = TextEditingController();
  final _designController = TextEditingController();
  final _tuneCodeController = TextEditingController();
  final _designCodeController = TextEditingController();

  @override
  void dispose() {
    for (final c in [
      _titleController,
      _descriptionController,
      _customSubcategoryController,
      _vehicleController,
      _engineController,
      _powerController,
      _torqueController,
      _modificationsController,
      _gameNameController,
      _inGameCarController,
      _buildController,
      _designController,
      _tuneCodeController,
      _designCodeController,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  String _newId() =>
      'p-${DateTime.now().millisecondsSinceEpoch}';

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final category = _category!;
    final now = DateTime.now();
    final project = Project(
      id: _newId(),
      title: _titleController.text.trim(),
      description: _descriptionController.text.trim(),
      category: category,
      subcategory: _resolvedSubcategory,
      status: _status,
      visibility: _visibility,
      coverImagePath: _coverImagePath ?? '',
      ownerName: widget.store.userName,
      createdAt: now,
      updatedAt: now,
      automotiveData: category == ProjectCategory.automotivo
          ? AutomotiveData(
              vehicle: _vehicleController.text.trim(),
              engine: _engineController.text.trim(),
              power: _powerController.text.trim(),
              torque: _torqueController.text.trim(),
              modifications: _modificationsController.text
                  .split(',')
                  .map((e) => e.trim())
                  .where((e) => e.isNotEmpty)
                  .toList(),
            )
          : null,
      inGameCarData: category == ProjectCategory.carrosEmJogos
          ? InGameCarData(
              gameName: _gameNameController.text.trim(),
              car: _inGameCarController.text.trim(),
              build: _buildController.text.trim(),
              design: _designController.text.trim(),
              tuneCode: _tuneCodeController.text.trim(),
              designCode: _designCodeController.text.trim(),
            )
          : null,
    );
    await widget.store.addProject(project);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Projeto criado!')),
    );
    widget.onCreated();
  }

  @override
  Widget build(BuildContext context) {
    if (_category == null) {
      return _buildCategoryPicker();
    }
    return _buildForm();
  }

  Widget _buildCategoryPicker() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(
          'O que você vai criar?',
          style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 6),
        const Text(
          'Escolha a categoria do projeto. Você pode mudar os detalhes depois.',
          style: TextStyle(color: Colors.grey),
        ),
        const SizedBox(height: 20),
        _categoryTile(
          ProjectCategory.automotivo,
          Icons.directions_car,
          'Automotivo',
          'Carros, motos, tuning, JDM, restauração e mais.',
        ),
        _categoryTile(
          ProjectCategory.carrosEmJogos,
          Icons.sports_esports,
          'Carros em jogos',
          'Carros tunados em jogos como Forza Horizon 6: builds, tunes e designs.',
        ),
        _categoryTile(
          ProjectCategory.outra,
          Icons.build,
          'Outra',
          'Tecnologia, design, impressão 3D e criações pessoais.',
        ),
      ],
    );
  }

  Widget _categoryTile(
    ProjectCategory category,
    IconData icon,
    String title,
    String subtitle,
  ) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: ListTile(
        leading: Icon(icon, size: 32),
        title: Text(title,
            style: const TextStyle(fontWeight: FontWeight.bold)),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => setState(() => _category = category),
      ),
    );
  }

  Widget _buildForm() {
    final category = _category!;
    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              TextButton.icon(
                onPressed: () => setState(() => _category = null),
                icon: const Icon(Icons.arrow_back, size: 18),
                label: Text(category.label),
              ),
              const Spacer(),
              const Text('Novo projeto',
                  style: TextStyle(fontWeight: FontWeight.bold)),
            ],
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _titleController,
            decoration: const InputDecoration(labelText: 'Nome do projeto *'),
            validator: (v) =>
                (v == null || v.trim().isEmpty) ? 'Informe o nome' : null,
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _descriptionController,
            decoration:
                const InputDecoration(labelText: 'Descrição *'),
            maxLines: 4,
            validator: (v) => (v == null || v.trim().isEmpty)
                ? 'Informe uma descrição'
                : null,
          ),
          const SizedBox(height: 12),
          const Text('Foto de capa (opcional)',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          if (_coverImagePath != null)
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image.file(
                File(_coverImagePath!),
                height: 180,
                width: double.infinity,
                fit: BoxFit.cover,
              ),
            ),
          if (_coverImagePath != null) const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _pickCover(ImageSource.gallery),
                  icon: const Icon(Icons.photo_library, size: 18),
                  label: const Text('Escolher da galeria'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _pickCover(ImageSource.camera),
                  icon: const Icon(Icons.photo_camera, size: 18),
                  label: const Text('Tirar foto'),
                ),
              ),
            ],
          ),
          if (_coverImagePath != null)
            TextButton.icon(
              onPressed: () => setState(() => _coverImagePath = null),
              icon: const Icon(Icons.delete_outline, size: 18),
              label: const Text('Remover foto'),
            ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            initialValue: _selectedSubcategory,
            decoration: const InputDecoration(
              labelText: 'Subcategoria (opcional)',
              hintText: 'Escolha uma subcategoria',
            ),
            items: _subcategoryOptions
                .map((o) => DropdownMenuItem(value: o, child: Text(o)))
                .toList(),
            onChanged: (v) => setState(() => _selectedSubcategory = v),
          ),
          if (_selectedSubcategory == _customSubcategoryOption) ...[
            const SizedBox(height: 12),
            TextFormField(
              controller: _customSubcategoryController,
              decoration: const InputDecoration(
                labelText: 'Digite a subcategoria *',
                hintText: 'Ex.: Restauração, Lowrider, Impressão 3D',
              ),
              validator: (v) => (v == null || v.trim().isEmpty)
                  ? 'Digite a subcategoria ou escolha outra opção'
                  : null,
            ),
          ],
          const SizedBox(height: 12),
          DropdownButtonFormField<ProjectStatus>(
            initialValue: _status,
            decoration: const InputDecoration(labelText: 'Status'),
            items: ProjectStatus.values
                .map((s) => DropdownMenuItem(value: s, child: Text(s.label)))
                .toList(),
            onChanged: (v) => setState(() => _status = v ?? _status),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<ProjectVisibility>(
            initialValue: _visibility,
            decoration: const InputDecoration(
                labelText: 'Visibilidade (privado por padrão)'),
            items: ProjectVisibility.values
                .map((v) => DropdownMenuItem(value: v, child: Text(v.label)))
                .toList(),
            onChanged: (v) =>
                setState(() => _visibility = v ?? _visibility),
          ),
          if (category == ProjectCategory.automotivo) ...[
            const SizedBox(height: 20),
            const Text('Ficha do veículo',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            TextFormField(
                controller: _vehicleController,
                decoration:
                    const InputDecoration(labelText: 'Veículo (ex.: S15 1999)')),
            const SizedBox(height: 12),
            TextFormField(
                controller: _engineController,
                decoration: const InputDecoration(labelText: 'Motor')),
            const SizedBox(height: 12),
            TextFormField(
                controller: _powerController,
                decoration:
                    const InputDecoration(labelText: 'Potência (ex.: 250 cv)')),
            const SizedBox(height: 12),
            TextFormField(
                controller: _torqueController,
                decoration:
                    const InputDecoration(labelText: 'Torque (ex.: 28 kgfm)')),
            const SizedBox(height: 12),
            TextFormField(
              controller: _modificationsController,
              decoration: const InputDecoration(
                  labelText: 'Modificações (separadas por vírgula)'),
            ),
          ],
          if (category == ProjectCategory.carrosEmJogos) ...[
            const SizedBox(height: 20),
            const Text('Ficha do carro no jogo',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            TextFormField(
              controller: _gameNameController,
              decoration: const InputDecoration(
                  labelText: 'Jogo (ex.: Forza Horizon 6)'),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _inGameCarController,
              decoration: const InputDecoration(
                  labelText: 'Carro (ex.: Nissan Silvia S15)'),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _buildController,
              decoration: const InputDecoration(
                  labelText: 'Build / Tunagem'),
              maxLines: 3,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _designController,
              decoration: const InputDecoration(
                  labelText: 'Design / Livery'),
              maxLines: 3,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _tuneCodeController,
              decoration: const InputDecoration(
                  labelText: 'Código do tune (opcional)'),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _designCodeController,
              decoration: const InputDecoration(
                  labelText: 'Código do design (opcional)'),
            ),
          ],
          const SizedBox(height: 24),
          ElevatedButton(
            onPressed: _save,
            child: const Text('Criar projeto'),
          ),
          const SizedBox(height: 8),
          OutlinedButton(
            onPressed: () => setState(() => _category = null),
            child: const Text('Voltar e trocar a categoria'),
          ),
        ],
      ),
    );
  }
}
