import 'package:flutter/material.dart';

import '../models/project.dart';
import '../services/store.dart';
import '../widgets/project_card.dart';

/// Perfil do usuário (documento mestre, seção 7).
/// Nome e bio editáveis localmente; mostra os projetos do usuário
/// e contagens. Sem login/servidor no MVP.
class ProfileScreen extends StatelessWidget {
  final RevoraStore store;
  final void Function(Project project) openProject;

  const ProfileScreen({
    super.key,
    required this.store,
    required this.openProject,
  });

  Future<void> _editProfile(BuildContext context) async {
    final nameController = TextEditingController(text: store.userName);
    final bioController = TextEditingController(text: store.userBio);
    final formKey = GlobalKey<FormState>();
    final saved = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Editar perfil'),
        content: Form(
          key: formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: nameController,
                decoration: const InputDecoration(labelText: 'Nome *'),
                validator: (v) => (v == null || v.trim().isEmpty)
                    ? 'Informe o nome'
                    : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: bioController,
                decoration: const InputDecoration(labelText: 'Biografia'),
                maxLines: 3,
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancelar'),
          ),
          ElevatedButton(
            onPressed: () {
              if (formKey.currentState!.validate()) {
                Navigator.pop(context, true);
              }
            },
            child: const Text('Salvar'),
          ),
        ],
      ),
    );
    if (saved == true) {
      await store.updateProfile(nameController.text, bioController.text);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final myProjects = store.myProjects;
        final savedCount =
            store.projects.where((p) => p.saved).length;
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 36,
                  backgroundColor: Theme.of(context).colorScheme.primary,
                  child: Text(
                    store.userName.isNotEmpty
                        ? store.userName[0].toUpperCase()
                        : '?',
                    style: const TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        store.userName,
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        store.userBio,
                        style: const TextStyle(color: Colors.grey),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.edit),
                  onPressed: () => _editProfile(context),
                  tooltip: 'Editar perfil',
                ),
              ],
            ),
            const SizedBox(height: 20),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _stat('${myProjects.length}', 'Projetos'),
                _stat('${store.totalLikes}', 'Curtidas'),
                _stat('$savedCount', 'Salvos'),
              ],
            ),
            const SizedBox(height: 20),
            const Text(
              'Meus projetos',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            if (myProjects.isEmpty)
              const Text(
                'Você ainda não criou nenhum projeto. Vá na aba Criar '
                'e conte a história do seu primeiro projeto.',
                style: TextStyle(color: Colors.grey),
              ),
            ...myProjects.map((project) => ProjectCard(
                  project: project,
                  onTap: () => openProject(project),
                  onLike: () => store.toggleLike(project.id),
                  onSave: () => store.toggleSave(project.id),
                )),
            const SizedBox(height: 16),
            const Text(
              'Conta local (MVP): sem login e sem servidor ainda. '
              'O login com Firebase chega na próxima fase.',
              style: TextStyle(color: Colors.grey, fontSize: 12),
            ),
          ],
        );
      },
    );
  }

  Widget _stat(String value, String label) {
    return Column(
      children: [
        Text(value,
            style:
                const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
        Text(label, style: const TextStyle(color: Colors.grey)),
      ],
    );
  }
}
