import { db } from "./db";
import { randomBytes } from "crypto";
import type { Item } from "@prisma/client";
import { hashPassword } from "./auth";

// Demo data seeder — creates a realistic sample studio workspace.
// Refuses to run twice, so it can never delete work added to the demo workspace.
// Demo users get random passwords; an admin sets a real one under Users.

export const DEMO_SLUG = "northstar-studio";

export async function seedDemoData() {
  // 1. Users
  const users = await Promise.all(
    [
      { email: "admin@mpam.dev", name: "Studio Admin", role: "ADMIN" as const, title: "Operations Lead" },
      { email: "maya@mpam.dev", name: "Maya Chen", role: "INTERNAL" as const, title: "Producer" },
      { email: "diego@mpam.dev", name: "Diego Alvarez", role: "INTERNAL" as const, title: "Post Supervisor" },
      { email: "reviewer@mpam.dev", name: "Jordan Blake", role: "REVIEWER" as const, title: "Legal Reviewer" },
      { email: "performer@mpam.dev", name: "Aria Nakamura", role: "PERFORMER" as const, title: "Lead Performer" },
    ].map(async (u) => {
      const existing = await db.user.findUnique({ where: { email: u.email } });
      if (existing) return existing;
      return db.user.create({
        data: { ...u, password: hashPassword(randomBytes(24).toString("hex")) },
      });
    })
  );
  const [admin, maya, diego, reviewer, performer] = users;

  // 2. Workspace
  const workspace = await db.workspace.create({
    data: {
      name: "NorthStar Studio",
      slug: DEMO_SLUG,
      description: "Demo media production workspace for AI & commercial asset management.",
    },
  });

  await db.workspaceMember.createMany({
    data: [
      { workspaceId: workspace.id, userId: admin.id, role: "ADMIN" },
      { workspaceId: workspace.id, userId: maya.id, role: "INTERNAL" },
      { workspaceId: workspace.id, userId: diego.id, role: "INTERNAL" },
      { workspaceId: workspace.id, userId: reviewer.id, role: "REVIEWER" },
      { workspaceId: workspace.id, userId: performer.id, role: "PERFORMER" },
    ],
  });

  // 3. Performers
  const performers = await Promise.all(
    [
      { name: "Aria Nakamura", type: "ACTOR" as const, email: "aria@talent.co", phone: "+1-555-0142", representative: "Sasha Kim", representativeEmail: "sasha@talent.co", status: "ACTIVE" as const, bio: "Lead performer in commercial and episodic content. Based in Los Angeles.", location: "Los Angeles, CA", avatarUrl: "/demo/performer-aria.jpg" },
      { name: "Marcus Reed", type: "ACTOR" as const, email: "marcus@talent.co", phone: "+1-555-0188", representative: "Sasha Kim", representativeEmail: "sasha@talent.co", status: "PENDING" as const, bio: "Supporting performer, specializes in dramatic roles.", location: "Vancouver, BC", avatarUrl: "/demo/performer-marcus.jpg" },
      { name: "Lena Park", type: "VOICE_ARTIST" as const, email: "lena@voicework.io", phone: "+1-555-0210", representative: null, representativeEmail: null, status: "ACTIVE" as const, bio: "Voice artist for narration and dubbing in EN/KO.", location: "Seoul, KR", avatarUrl: "/demo/performer-lena.jpg" },
      { name: "The Echoes", type: "MUSICIAN" as const, email: "booking@echoes.band", phone: "+1-555-0301", representative: "Tone Agency", representativeEmail: "booking@toneagency.com", status: "ON_HOLD" as const, bio: "Indie band providing score and licensed tracks.", location: "Austin, TX", avatarUrl: "/demo/performer-echoes.jpg" },
      { name: "Vega Studio Crew", type: "CREW" as const, email: "crew@vegastudio.com", phone: "+1-555-0401", representative: null, representativeEmail: null, status: "ACTIVE" as const, bio: "Cinematography and lighting crew.", location: "Austin, TX", avatarUrl: null },
    ].map((p) =>
      db.performer.create({ data: { ...p, workspaceId: workspace.id, tags: "demo" } })
    )
  );
  const [aria, marcus, lena, echoes, crew] = performers;

  // 4. Project
  const project = await db.project.create({
    data: {
      workspaceId: workspace.id,
      name: "Aurora — Brand Film Q4",
      code: "AUR-2025-Q4",
      description:
        "Hero brand film for the Aurora product launch. Includes principal photography, voice-over, and licensed score. Requires talent approvals and territory usage rights.",
      status: "IN_PROGRESS",
      ownerId: maya.id,
      startDate: new Date("2025-09-01"),
      dueDate: new Date("2025-12-15"),
      tags: "brand-film,hero,launch",
      coverColor: "violet",
    },
  });

  // 5. Scenes & Shots
  const scene1 = await db.scene.create({ data: { projectId: project.id, name: "Scene 1 — Awakening", code: "S1", description: "Opening sequence. Dawn over the city.", sortOrder: 0 } });
  const scene2 = await db.scene.create({ data: { projectId: project.id, name: "Scene 2 — The Reveal", code: "S2", description: "Product reveal with principal performer.", sortOrder: 1 } });
  const scene3 = await db.scene.create({ data: { projectId: project.id, name: "Scene 3 — Momentum", code: "S3", description: "Montage of lifestyle moments.", sortOrder: 2 } });

  const shot1a = await db.shot.create({ data: { sceneId: scene1.id, name: "S1.1 — Wide Establishing", code: "S1.1", description: "Drone wide of skyline at dawn.", duration: "0:08", sortOrder: 0 } });
  const shot1b = await db.shot.create({ data: { sceneId: scene1.id, name: "S1.2 — Performer Close-Up", code: "S1.2", description: "Aria waking, soft window light.", duration: "0:06", sortOrder: 1 } });
  const shot2a = await db.shot.create({ data: { sceneId: scene2.id, name: "S2.1 — Product Hero", code: "S2.1", description: "Macro product on turntable.", duration: "0:05", sortOrder: 0 } });
  const shot2b = await db.shot.create({ data: { sceneId: scene2.id, name: "S2.2 — Performer Interaction", code: "S2.2", description: "Aria engaging with product.", duration: "0:10", sortOrder: 1 } });
  const shot3a = await db.shot.create({ data: { sceneId: scene3.id, name: "S3.1 — Lifestyle Montage", code: "S3.1", description: "Multiple lifestyle beats.", duration: "0:15", sortOrder: 0 } });

  // 6. Items (workflow board)
  const now = new Date();
  const days = (n: number) => new Date(now.getTime() + n * 86400000);

  const items = [
    { name: "S1.1 — Skyline establishing plate", type: "SHOT" as const, status: "APPROVED" as const, sceneId: scene1.id, shotId: shot1a.id, assigneeId: diego.id, priority: "MEDIUM", dueDate: days(-2), description: "Locked picture. Color graded." },
    { name: "S1.2 — Aria close-up selects", type: "SHOT" as const, status: "REVIEW" as const, sceneId: scene1.id, shotId: shot1b.id, assigneeId: diego.id, priority: "HIGH", dueDate: days(1), description: "Awaiting director select." },
    { name: "S2.1 — Product hero turntable", type: "SHOT" as const, status: "IN_PROGRESS" as const, sceneId: scene2.id, shotId: shot2a.id, assigneeId: maya.id, priority: "HIGH", dueDate: days(2), description: "CGI comp in progress." },
    { name: "S2.2 — Performer interaction scene", type: "SHOT" as const, status: "BACKLOG" as const, sceneId: scene2.id, shotId: shot2b.id, assigneeId: null, priority: "MEDIUM", dueDate: days(5), description: "Pending talent availability." },
    { name: "S3.1 — Lifestyle montage edit", type: "SHOT" as const, status: "ON_HOLD" as const, sceneId: scene3.id, shotId: shot3a.id, assigneeId: diego.id, priority: "LOW", dueDate: days(8), description: "Blocked on music license." },
    { name: "VO record — EN/KO narration", type: "DELIVERABLE" as const, status: "REVIEW" as const, sceneId: null, shotId: null, assigneeId: maya.id, priority: "HIGH", dueDate: days(3), description: "Lena Park VO delivered, in QC." },
    { name: "Score license — 'Echoes' track 03", type: "ASSET_REFERENCE" as const, status: "BACKLOG" as const, sceneId: null, shotId: null, assigneeId: null, priority: "URGENT", dueDate: days(4), description: "Need sync rights for broadcast + streaming." },
    { name: "Final master export — 16:9 + 9:16", type: "DELIVERABLE" as const, status: "BACKLOG" as const, sceneId: null, shotId: null, assigneeId: diego.id, priority: "MEDIUM", dueDate: days(12), description: "Deliverables for paid media." },
  ];

  const createdItems: Item[] = [];
  for (const it of items) {
    createdItems.push(
      await db.item.create({ data: { ...it, projectId: project.id, sortOrder: createdItems.length } })
    );
  }
  const [, closeup, , , , voItem, scoreItem, masterItem] = createdItems;

  // 7. Performer-Item links
  await db.performerItem.createMany({
    data: [
      { performerId: aria.id, itemId: createdItems[1].id, role: "Principal" },
      { performerId: aria.id, itemId: createdItems[3].id, role: "Principal" },
      { performerId: lena.id, itemId: createdItems[5].id, role: "Voice Artist" },
      { performerId: echoes.id, itemId: createdItems[6].id, role: "Music License" },
      { performerId: crew.id, itemId: createdItems[0].id, role: "Cinematography" },
    ],
  });

  // 8. Assets
  const assets = [
    { name: "S1.1 Skyline plate v3", originalName: "skyline_plate_v3.mp4", mimeType: "video/mp4", type: "VIDEO" as const, itemId: createdItems[0].id, url: "/demo/asset-skyline.jpg", thumbnailUrl: "/demo/asset-skyline.jpg", size: 84_200_000 },
    { name: "S1.2 Aria close-up selects", originalName: "aria_closeup_selects.mov", mimeType: "video/quicktime", type: "VIDEO" as const, itemId: createdItems[1].id, url: "/demo/asset-aria.jpg", thumbnailUrl: "/demo/asset-aria.jpg", size: 152_000_000 },
    { name: "S2.1 Product hero still", originalName: "product_hero.jpg", mimeType: "image/jpeg", type: "IMAGE" as const, itemId: createdItems[2].id, url: "/demo/asset-product.jpg", thumbnailUrl: "/demo/asset-product.jpg", size: 4_800_000 },
    { name: "VO EN narration final", originalName: "vo_en_narration.wav", mimeType: "audio/wav", type: "AUDIO" as const, itemId: createdItems[5].id, url: "/demo/asset-vo.svg", thumbnailUrl: null, size: 28_000_000 },
    { name: "Echoes track 03 reference", originalName: "echoes_track03.mp3", mimeType: "audio/mpeg", type: "AUDIO" as const, itemId: createdItems[6].id, url: "/demo/asset-music.svg", thumbnailUrl: null, size: 9_400_000 },
    { name: "Talent release — Aria Nakamura", originalName: "aria_release.pdf", mimeType: "application/pdf", type: "DOCUMENT" as const, itemId: createdItems[1].id, url: "/demo/asset-doc.svg", thumbnailUrl: null, size: 320_000 },
    { name: "Storyboard deck", originalName: "storyboard_deck.pdf", mimeType: "application/pdf", type: "DOCUMENT" as const, itemId: null, url: "/demo/asset-doc.svg", thumbnailUrl: null, size: 2_100_000 },
    { name: "S2.2 interaction stills", originalName: "interaction_stills.zip", mimeType: "application/zip", type: "OTHER" as const, itemId: createdItems[3].id, url: "/demo/asset-archive.svg", thumbnailUrl: null, size: 64_000_000 },
  ];
  for (const a of assets) {
    await db.asset.create({
      data: {
        ...a,
        projectId: project.id,
        storagePath: a.url,
        description: a.name,
        uploadedById: diego.id,
        tags: "demo",
      },
    });
  }

  // 9. Approval requests
  const ap1 = await db.approvalRequest.create({
    data: {
      projectId: project.id,
      itemId: createdItems[1].id,
      performerId: aria.id,
      requesterId: maya.id,
      reviewerId: reviewer.id,
      title: "Aria Nakamura — Principal performance usage",
      description: "Approval for use of principal performance in broadcast and streaming for the Aurora brand film, 12 months, North America + EMEA.",
      status: "PENDING",
      usageType: "BROADCAST",
      territory: "North America, EMEA",
      usagePeriodStart: new Date("2025-12-15"),
      usagePeriodEnd: new Date("2026-12-15"),
      media: "Broadcast TV, Streaming VOD, Social Media cut-downs",
      conditions: "No use in political/adult content. Credit on request. Talent fee tier A.",
      dueDate: days(3),
    },
  });
  const ap2 = await db.approvalRequest.create({
    data: {
      projectId: project.id,
      itemId: createdItems[5].id,
      performerId: lena.id,
      requesterId: maya.id,
      reviewerId: reviewer.id,
      title: "Lena Park — VO narration usage",
      description: "Voice-over narration license for EN/KO versions.",
      status: "APPROVED",
      usageType: "STREAMING",
      territory: "Global",
      usagePeriodStart: new Date("2025-12-15"),
      usagePeriodEnd: new Date("2027-12-15"),
      media: "Streaming VOD",
      conditions: "Per-word rate tier B. Credit in end titles.",
      dueDate: days(-1),
      decidedAt: days(-1),
      reviewerNotes: "Approved. Please ensure credit is included in deliverables.",
    },
  });
  const ap3 = await db.approvalRequest.create({
    data: {
      projectId: project.id,
      itemId: createdItems[6].id,
      performerId: echoes.id,
      requesterId: maya.id,
      reviewerId: reviewer.id,
      title: "The Echoes — Sync license track 03",
      description: "Sync license for 'Echoes — Track 03' in broadcast + streaming cut.",
      status: "REVISION_REQUESTED",
      usageType: "BROADCAST",
      territory: "North America",
      usagePeriodStart: new Date("2025-12-15"),
      usagePeriodEnd: new Date("2026-06-15"),
      media: "Broadcast TV, Streaming VOD",
      conditions: "6-month initial term with option to renew.",
      dueDate: days(4),
      decidedAt: days(0),
      reviewerNotes: "Need extended term to 12 months and add social media to media list.",
    },
  });
  const ap4 = await db.approvalRequest.create({
    data: {
      projectId: project.id,
      itemId: createdItems[3].id,
      performerId: marcus.id,
      requesterId: diego.id,
      reviewerId: null,
      title: "Marcus Reed — Supporting performance usage",
      description: "Approval pending assignment to external reviewer.",
      status: "PENDING",
      usageType: "STREAMING",
      territory: "North America",
      usagePeriodStart: new Date("2025-12-15"),
      usagePeriodEnd: new Date("2026-12-15"),
      media: "Streaming VOD",
      conditions: "Supporting tier fee.",
      dueDate: days(7),
    },
  });

  // 10. Rights records
  await db.rightsRecord.createMany({
    data: [
      { approvalRequestId: ap2.id, performerId: lena.id, usageType: "STREAMING", territory: "Global", usagePeriodStart: new Date("2025-12-15"), usagePeriodEnd: new Date("2027-12-15"), media: "Streaming VOD", status: "APPROVED", notes: "Credit in end titles." },
      { approvalRequestId: ap1.id, performerId: aria.id, usageType: "BROADCAST", territory: "North America, EMEA", usagePeriodStart: new Date("2025-12-15"), usagePeriodEnd: new Date("2026-12-15"), media: "Broadcast TV, Streaming VOD, Social Media", status: "PENDING", notes: "Pending talent sign-off." },
      { performerId: aria.id, usageType: "SOCIAL_MEDIA", territory: "Global", usagePeriodStart: new Date("2025-12-15"), usagePeriodEnd: new Date("2026-03-15"), media: "Instagram, TikTok", status: "APPROVED", notes: "Organic social only, 90 days." },
      { performerId: marcus.id, usageType: "STREAMING", territory: "North America", usagePeriodStart: new Date("2025-12-15"), usagePeriodEnd: new Date("2026-12-15"), media: "Streaming VOD", status: "PENDING", notes: "Awaiting assignment." },
    ],
  });

  // 11. Activity log
  const activities: Array<[string, string, string, string]> = [
    [maya.id, "project.create", "project", project.name],
    [maya.id, "scene.create", "scene", scene1.name],
    [diego.id, "asset.upload", "asset", assets[0].name],
    [diego.id, "asset.upload", "asset", assets[1].name],
    [maya.id, "approval.create", "approval", ap1.title],
    [reviewer.id, "approval.approve", "approval", ap2.title],
    [reviewer.id, "approval.revision", "approval", ap3.title],
    [maya.id, "performer.create", "performer", aria.name],
    [diego.id, "item.update", "item", closeup.name],
    [admin.id, "user.invite", "user", reviewer.name],
  ];
  for (let i = 0; i < activities.length; i++) {
    const [uid, action, et, en] = activities[i];
    await db.activityLog.create({
      data: {
        userId: uid,
        workspaceId: workspace.id,
        action,
        entityType: et,
        entityId: project.id,
        entityName: en,
        createdAt: new Date(now.getTime() - (activities.length - i) * 3600_000 * 3),
      },
    });
  }

  return { workspaceId: workspace.id, projectId: project.id, userCount: users.length, performerCount: performers.length, itemCount: createdItems.length };
}
