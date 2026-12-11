import 'package:shared_preferences/shared_preferences.dart';

import '../models/project.dart';

/// Abstração do repositório de projetos.
///
/// O MVP usa [LocalProjectRepository] (SharedPreferences, sem servidor).
/// Quando o Firebase chegar (Fase 1 do documento mestre), basta criar um
/// `FirebaseProjectRepository` implementando esta mesma interface e trocar
/// a instância em [RevoraStore] — nenhuma tela precisa mudar.
abstract class ProjectRepository {
  Future<List<Project>> loadProjects();
  Future<void> saveProjects(List<Project> projects);
}

/// Persistência local em SharedPreferences (JSON).
class LocalProjectRepository implements ProjectRepository {
  static const _key = 'revora_projects_v1';
  static const _seededKey = 'revora_projects_seeded_v1';

  @override
  Future<List<Project>> loadProjects() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_key);
    if (raw == null || raw.isEmpty) {
      final seed = seedProjects();
      await saveProjects(seed);
      await prefs.setBool(_seededKey, true);
      return seed;
    }
    try {
      return Project.decodeList(raw);
    } catch (_) {
      // Dados corrompidos: volta aos exemplos para não abrir tela vazia.
      final seed = seedProjects();
      await saveProjects(seed);
      return seed;
    }
  }

  @override
  Future<void> saveProjects(List<Project> projects) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_key, Project.encodeList(projects));
  }

  /// 3 projetos de exemplo, marcados como tal, para o app não abrir vazio.
  static List<Project> seedProjects() {
    final now = DateTime.now();
    return [
      Project(
        id: 'exemplo-s15',
        title: 'Nissan Silvia S15 — restauração e stance',
        description:
            'Restauração e preparação de uma Silvia S15: suspensão, rodas e '
            'o caminho até o setup stance que sempre quis. O diário registra '
            'cada etapa, peça e problema encontrado.',
        category: ProjectCategory.automotivo,
        subcategory: 'JDM',
        status: ProjectStatus.emConstrucao,
        visibility: ProjectVisibility.publico,
        ownerName: 'Equipe REVORA',
        isExample: true,
        createdAt: now.subtract(const Duration(days: 45)),
        updatedAt: now.subtract(const Duration(days: 2)),
        automotiveData: const AutomotiveData(
          vehicle: 'Nissan Silvia S15 (1999)',
          engine: 'SR20DET 2.0 turbo',
          power: '250 cv (meta: 350 cv)',
          torque: '28 kgfm',
          modifications: [
            'Suspensão coilover',
            'Rodas 18"',
            'Escapamento esportivo',
          ],
        ),
        updates: [
          ProjectUpdate(
            id: 'exemplo-s15-u1',
            title: 'Compra do carro',
            description:
                'Encontrei a S15 depois de meses procurando. Lataria boa, '
                'motor funcionando, mas suspensão original cansada.',
            completedSteps: 'Compra fechada; revisão básica feita.',
            problems: 'Vazamento pequeno na junta do cárter.',
            nextGoals: 'Trocar a suspensão e medir a altura ideal.',
            date: now.subtract(const Duration(days: 45)),
          ),
          ProjectUpdate(
            id: 'exemplo-s15-u2',
            title: 'Instalação da suspensão coilover',
            description:
                'Coilover instalado e altura ajustada. O carro já mudou '
                'completamente de postura.',
            completedSteps: 'Coilover instalado; alinhamento feito.',
            problems: 'Um dos amortecedores veio com a rosca travada.',
            nextGoals: 'Instalar as rodas 18" e testar na rua.',
            date: now.subtract(const Duration(days: 2)),
          ),
        ],
        likes: 128,
      ),
      Project(
        id: 'exemplo-s15-fh6',
        title: 'Nissan Silvia S15 — tune de drift no Forza Horizon 6',
        description:
            'Uma Silvia S15 tunada dentro do Forza Horizon 6: build de '
            'drift, ajustes de suspensão e diferencial, e um design '
            'próprio. O diário registra cada mudança de tune e de design.',
        category: ProjectCategory.carrosEmJogos,
        subcategory: 'Drift',
        status: ProjectStatus.emDesenvolvimento,
        visibility: ProjectVisibility.publico,
        ownerName: 'Equipe REVORA',
        isExample: true,
        createdAt: now.subtract(const Duration(days: 30)),
        updatedAt: now.subtract(const Duration(days: 5)),
        inGameCarData: const InGameCarData(
          gameName: 'Forza Horizon 6',
          car: 'Nissan Silvia S15 (1999)',
          build:
              'Build de drift: motor com turbo, suspensão mais firme, diferencial travado e pneus de drift.',
          design:
              'Livery em preto e laranja, com faixas laterais e rodas bronze.',
          tuneCode: '',
          designCode: '',
        ),
        updates: [
          ProjectUpdate(
            id: 'exemplo-s15-fh6-u1',
            title: 'Primeira build de drift',
            description:
                'Montei a primeira build focada em drift: mais potência, '
                'suspensão firme e diferencial travado. O carro já entra '
                'de lado com muito mais facilidade.',
            completedSteps: 'Turbo instalado; suspensão e diferencial ajustados.',
            problems: 'Traseira escapando demais nas curvas lentas.',
            nextGoals: 'Ajustar a pressão dos pneus e o diferencial.',
            date: now.subtract(const Duration(days: 30)),
          ),
          ProjectUpdate(
            id: 'exemplo-s15-fh6-u2',
            title: 'Novo design e ajuste fino do tune',
            description:
                'Criei o design preto e laranja e refinei o tune: o carro '
                'ficou mais previsível no drift e mais bonito nas fotos.',
            completedSteps: 'Design aplicado; tune ajustado e testado.',
            problems: 'O design ficou torto no para-choque traseiro.',
            nextGoals: 'Corrigir o design e testar em outra pista.',
            date: now.subtract(const Duration(days: 5)),
          ),
        ],
        likes: 64,
      ),
      Project(
        id: 'exemplo-3d',
        title: 'Suporte de headset impresso em 3D',
        description:
            'Projeto de impressão 3D: um suporte de mesa para headset, '
            'modelado do zero e impresso em PLA. Ideia, medidas e testes '
            'de resistência registrados no diário.',
        category: ProjectCategory.outra,
        subcategory: '',
        status: ProjectStatus.planejamento,
        visibility: ProjectVisibility.publico,
        ownerName: 'Equipe REVORA',
        isExample: true,
        createdAt: now.subtract(const Duration(days: 12)),
        updatedAt: now.subtract(const Duration(days: 12)),
        updates: [
          ProjectUpdate(
            id: 'exemplo-3d-u1',
            title: 'Medidas e primeiro modelo',
            description:
                'Medi o headset e desenhei o primeiro modelo. Ainda falta '
                'decidir a espessura da base.',
            completedSteps: 'Medidas anotadas; modelo inicial desenhado.',
            problems: 'Base fina demais pode quebrar com o peso.',
            nextGoals: 'Reforçar a base e imprimir o primeiro teste.',
            date: now.subtract(const Duration(days: 12)),
          ),
        ],
        likes: 21,
      ),
    ];
  }
}
