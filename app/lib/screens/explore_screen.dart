import 'package:flutter/material.dart';

import '../models/project.dart';
import '../services/store.dart';
import '../widgets/project_card.dart';

/// Explorar — encontrar projetos com filtros e busca
/// (documento mestre, seção 8).
class ExploreScreen extends StatefulWidget {
  final RevoraStore store;
  final void Function(Project project) openProject;

  const ExploreScreen({
    super.key,
    required this.store,
    required this.openProject,
  });

  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends State<ExploreScreen> {
  ProjectCategory? _category;
  ProjectStatus? _status;
  String _query = '';

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.store,
      builder: (context, _) {
        final results = widget.store.projects.where((p) {
          if (_category != null && p.category != _category) return false;
          if (_status != null && p.status != _status) return false;
          if (_query.isNotEmpty &&
              !p.title.toLowerCase().contains(_query.toLowerCase()) &&
              !p.description
                  .toLowerCase()
                  .contains(_query.toLowerCase())) {
            return false;
          }
          return true;
        }).toList();
        return Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
              child: TextField(
                decoration: const InputDecoration(
                  hintText: 'Buscar por título ou descrição...',
                  prefixIcon: Icon(Icons.search),
                ),
                onChanged: (value) => setState(() => _query = value),
              ),
            ),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding:
                  const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Row(
                children: [
                  _categoryChip(null, 'Todas as categorias'),
                  ...ProjectCategory.values
                      .map((c) => _categoryChip(c, c.label)),
                ],
              ),
            ),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                children: [
                  _statusChip(null, 'Todos os status'),
                  ...ProjectStatus.values
                      .map((s) => _statusChip(s, s.label)),
                ],
              ),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: results.isEmpty
                  ? const Center(
                      child: Text('Nenhum projeto encontrado com '
                          'esses filtros.'),
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: results.length,
                      itemBuilder: (context, index) {
                        final project = results[index];
                        return ProjectCard(
                          project: project,
                          onTap: () => widget.openProject(project),
                          onLike: () => widget.store.toggleLike(project.id),
                          onSave: () => widget.store.toggleSave(project.id),
                        );
                      },
                    ),
            ),
          ],
        );
      },
    );
  }

  Widget _categoryChip(ProjectCategory? category, String label) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: _category == category,
        onSelected: (_) => setState(() => _category = category),
      ),
    );
  }

  Widget _statusChip(ProjectStatus? status, String label) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: _status == status,
        onSelected: (_) => setState(() => _status = status),
      ),
    );
  }
}
