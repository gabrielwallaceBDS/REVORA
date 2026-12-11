import 'dart:convert';

/// Categorias de projeto do REVORA (documento mestre, seção 2).
/// Decisão 2026-12-10: a antiga categoria "Games" (desenvolvimento de
/// jogos) foi removida. No lugar dela, "Carros em jogos": carros tunados
/// em jogos já existentes, como Forza Horizon 6.
enum ProjectCategory { automotivo, carrosEmJogos, outra }

extension ProjectCategoryLabel on ProjectCategory {
  String get label {
    switch (this) {
      case ProjectCategory.automotivo:
        return 'Automotivo';
      case ProjectCategory.carrosEmJogos:
        return 'Carros em jogos';
      case ProjectCategory.outra:
        return 'Outra';
    }
  }

  static ProjectCategory fromString(String value) {
    // Compatibilidade com dados salvos antes da mudança, quando a
    // categoria se chamava "games".
    if (value == 'games') return ProjectCategory.carrosEmJogos;
    return ProjectCategory.values.firstWhere(
      (c) => c.name == value,
      orElse: () => ProjectCategory.outra,
    );
  }
}

/// Status do projeto (documento mestre, seção 3.1).
enum ProjectStatus {
  ideia,
  planejamento,
  emDesenvolvimento,
  emConstrucao,
  pausado,
  concluido,
  abandonado,
}

extension ProjectStatusLabel on ProjectStatus {
  String get label {
    switch (this) {
      case ProjectStatus.ideia:
        return 'Ideia';
      case ProjectStatus.planejamento:
        return 'Planejamento';
      case ProjectStatus.emDesenvolvimento:
        return 'Em desenvolvimento';
      case ProjectStatus.emConstrucao:
        return 'Em construção';
      case ProjectStatus.pausado:
        return 'Pausado';
      case ProjectStatus.concluido:
        return 'Concluído';
      case ProjectStatus.abandonado:
        return 'Abandonado';
    }
  }

  static ProjectStatus fromString(String value) {
    return ProjectStatus.values.firstWhere(
      (s) => s.name == value,
      orElse: () => ProjectStatus.ideia,
    );
  }
}

enum ProjectVisibility { publico, privado }

extension ProjectVisibilityLabel on ProjectVisibility {
  String get label {
    switch (this) {
      case ProjectVisibility.publico:
        return 'Público';
      case ProjectVisibility.privado:
        return 'Privado';
    }
  }

  static ProjectVisibility fromString(String value) {
    return ProjectVisibility.values.firstWhere(
      (v) => v.name == value,
      orElse: () => ProjectVisibility.privado,
    );
  }
}

/// Dados específicos da categoria Automotivo, guardados separados do
/// projeto (documento mestre, seção 11 — automotive_data).
class AutomotiveData {
  final String vehicle;
  final String engine;
  final String power;
  final String torque;
  final List<String> modifications;

  const AutomotiveData({
    this.vehicle = '',
    this.engine = '',
    this.power = '',
    this.torque = '',
    this.modifications = const [],
  });

  Map<String, dynamic> toJson() => {
        'vehicle': vehicle,
        'engine': engine,
        'power': power,
        'torque': torque,
        'modifications': modifications,
      };

  factory AutomotiveData.fromJson(Map<String, dynamic> json) {
    return AutomotiveData(
      vehicle: json['vehicle'] as String? ?? '',
      engine: json['engine'] as String? ?? '',
      power: json['power'] as String? ?? '',
      torque: json['torque'] as String? ?? '',
      modifications: (json['modifications'] as List<dynamic>? ?? [])
          .map((e) => e.toString())
          .toList(),
    );
  }
}

/// Dados específicos da categoria "Carros em jogos", guardados separados
/// do projeto (documento mestre, seção 2.2 — carros tunados em jogos).
class InGameCarData {
  final String gameName;
  final String car;
  final String build;
  final String design;
  final String tuneCode;
  final String designCode;

  const InGameCarData({
    this.gameName = '',
    this.car = '',
    this.build = '',
    this.design = '',
    this.tuneCode = '',
    this.designCode = '',
  });

  Map<String, dynamic> toJson() => {
        'gameName': gameName,
        'car': car,
        'build': build,
        'design': design,
        'tuneCode': tuneCode,
        'designCode': designCode,
      };

  factory InGameCarData.fromJson(Map<String, dynamic> json) {
    return InGameCarData(
      gameName: json['gameName'] as String? ?? '',
      car: json['car'] as String? ?? '',
      build: json['build'] as String? ?? '',
      design: json['design'] as String? ?? '',
      tuneCode: json['tuneCode'] as String? ?? '',
      designCode: json['designCode'] as String? ?? '',
    );
  }
}

/// Uma atualização do diário do projeto (documento mestre, seção 3.2).
class ProjectUpdate {
  final String id;
  final String title;
  final String description;
  final String completedSteps;
  final String problems;
  final String nextGoals;
  final DateTime date;
  // Foto da atualização do diário (opcional): caminho local da foto
  // copiada para a pasta de documentos do app (ver PhotoService).
  final String photoPath;

  const ProjectUpdate({
    required this.id,
    required this.title,
    required this.description,
    this.completedSteps = '',
    this.problems = '',
    this.nextGoals = '',
    required this.date,
    this.photoPath = '',
  });

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'description': description,
        'completedSteps': completedSteps,
        'problems': problems,
        'nextGoals': nextGoals,
        'date': date.toIso8601String(),
        'photoPath': photoPath,
      };

  factory ProjectUpdate.fromJson(Map<String, dynamic> json) {
    return ProjectUpdate(
      id: json['id'] as String? ?? '',
      title: json['title'] as String? ?? '',
      description: json['description'] as String? ?? '',
      completedSteps: json['completedSteps'] as String? ?? '',
      problems: json['problems'] as String? ?? '',
      nextGoals: json['nextGoals'] as String? ?? '',
      date: DateTime.tryParse(json['date'] as String? ?? '') ??
          DateTime.now(),
      // Projetos salvos antes do upload de fotos não têm o campo:
      // ficam sem foto, sem quebrar.
      photoPath: json['photoPath'] as String? ?? '',
    );
  }
}

/// Projeto — a principal unidade de conteúdo do REVORA (seção 3).
class Project {
  final String id;
  final String title;
  final String description;
  final ProjectCategory category;
  final String subcategory;
  final ProjectStatus status;
  final ProjectVisibility visibility;
  final String ownerName;
  final bool isExample;
  final DateTime createdAt;
  final DateTime updatedAt;
  final AutomotiveData? automotiveData;
  final InGameCarData? inGameCarData;
  final List<ProjectUpdate> updates;
  final int likes;
  final bool liked;
  final bool saved;
  // Foto de capa (opcional): caminho local da foto copiada para a
  // pasta de documentos do app (ver PhotoService).
  final String coverImagePath;

  const Project({
    required this.id,
    required this.title,
    required this.description,
    required this.category,
    this.subcategory = '',
    required this.status,
    this.visibility = ProjectVisibility.privado,
    this.ownerName = 'Você',
    this.isExample = false,
    required this.createdAt,
    required this.updatedAt,
    this.automotiveData,
    this.inGameCarData,
    this.updates = const [],
    this.likes = 0,
    this.liked = false,
    this.saved = false,
    this.coverImagePath = '',
  });

  Project copyWith({
    String? title,
    String? description,
    ProjectCategory? category,
    String? subcategory,
    ProjectStatus? status,
    ProjectVisibility? visibility,
    AutomotiveData? automotiveData,
    InGameCarData? inGameCarData,
    List<ProjectUpdate>? updates,
    DateTime? updatedAt,
    int? likes,
    bool? liked,
    bool? saved,
    String? coverImagePath,
  }) {
    return Project(
      id: id,
      title: title ?? this.title,
      description: description ?? this.description,
      category: category ?? this.category,
      subcategory: subcategory ?? this.subcategory,
      status: status ?? this.status,
      visibility: visibility ?? this.visibility,
      ownerName: ownerName,
      isExample: isExample,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      automotiveData: automotiveData ?? this.automotiveData,
      inGameCarData: inGameCarData ?? this.inGameCarData,
      updates: updates ?? this.updates,
      likes: likes ?? this.likes,
      liked: liked ?? this.liked,
      saved: saved ?? this.saved,
      coverImagePath: coverImagePath ?? this.coverImagePath,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'description': description,
        'category': category.name,
        'subcategory': subcategory,
        'status': status.name,
        'visibility': visibility.name,
        'ownerName': ownerName,
        'isExample': isExample,
        'createdAt': createdAt.toIso8601String(),
        'updatedAt': updatedAt.toIso8601String(),
        'automotiveData': automotiveData?.toJson(),
        'inGameCarData': inGameCarData?.toJson(),
        'updates': updates.map((u) => u.toJson()).toList(),
        'likes': likes,
        'liked': liked,
        'saved': saved,
        'coverImagePath': coverImagePath,
      };

  factory Project.fromJson(Map<String, dynamic> json) {
    return Project(
      id: json['id'] as String? ?? '',
      title: json['title'] as String? ?? '',
      description: json['description'] as String? ?? '',
      category:
          ProjectCategoryLabel.fromString(json['category'] as String? ?? ''),
      subcategory: json['subcategory'] as String? ?? '',
      status: ProjectStatusLabel.fromString(json['status'] as String? ?? ''),
      visibility: ProjectVisibilityLabel.fromString(
          json['visibility'] as String? ?? ''),
      ownerName: json['ownerName'] as String? ?? 'Você',
      isExample: json['isExample'] as bool? ?? false,
      createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ??
          DateTime.now(),
      updatedAt: DateTime.tryParse(json['updatedAt'] as String? ?? '') ??
          DateTime.now(),
      automotiveData: json['automotiveData'] == null
          ? null
          : AutomotiveData.fromJson(
              json['automotiveData'] as Map<String, dynamic>),
      // Dados antigos da categoria "Games" (gameData) são ignorados:
      // a categoria agora é "Carros em jogos", com inGameCarData.
      inGameCarData: json['inGameCarData'] == null
          ? null
          : InGameCarData.fromJson(
              json['inGameCarData'] as Map<String, dynamic>),
      updates: (json['updates'] as List<dynamic>? ?? [])
          .map((e) => ProjectUpdate.fromJson(e as Map<String, dynamic>))
          .toList(),
      likes: json['likes'] as int? ?? 0,
      liked: json['liked'] as bool? ?? false,
      saved: json['saved'] as bool? ?? false,
      // Projetos salvos antes do upload de fotos não têm o campo:
      // ficam sem foto de capa, sem quebrar.
      coverImagePath: json['coverImagePath'] as String? ?? '',
    );
  }

  static String encodeList(List<Project> projects) {
    return jsonEncode(projects.map((p) => p.toJson()).toList());
  }

  static List<Project> decodeList(String raw) {
    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .map((e) => Project.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
