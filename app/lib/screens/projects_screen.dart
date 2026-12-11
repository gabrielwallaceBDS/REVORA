import 'package:flutter/material.dart';

import '../models/project.dart';
import '../services/store.dart';
import '../widgets/project_card.dart';

/// Projetos — lista com filtro por categoria (documento mestre, seção 3).
class ProjectsScreen extends StatefulWidget {
  final RevoraStore store;
  final void Function(Project project) openProject;

  const ProjectsScreen({
    super.key,
    required this.store,
    required this.openProject,
  });

  @override
  State<ProjectsScreen> createState() => _ProjectsScreenState();
}

class _ProjectsScreenState extends State<ProjectsScreen> {
  ProjectCategory? _filter;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.store,
      builder: (context, _) {
        final projects = widget.store.projects
            .where((p) => _filter == null || p.category == _filter)
            .toList();
        return Column(
          children: [
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding:
                  const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Row(
                children: [
                  _filterChip(null, 'Todos'),
                  ...ProjectCategory.values
                      .map((c) => _filterChip(c, c.label)),
                ],
              ),
            ),
            Expanded(
              child: ListView.builder(
                padding: const EdgeInsets.all(16),
                itemCount: projects.length,
                itemBuilder: (context, index) {
                  final project = projects[index];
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

  Widget _filterChip(ProjectCategory? category, String label) {
    final selected = _filter == category;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: selected,
        onSelected: (_) => setState(() => _filter = category),
      ),
    );
  }
}
