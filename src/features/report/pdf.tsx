/// <reference types="vite/client" />
import {
  Document,
  Font,
  Svg,
  Path,
  Link,
  StyleSheet,
  Image,
  Page,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import inter from "@fontsource/inter/files/inter-latin-400-normal.woff?url";
import bold from "@fontsource/inter/files/inter-latin-700-normal.woff?url";
import { metadata, verifiedAttachment, type Report } from "./engine";
import type { Evidence } from "../evidence/model";

Font.register({
  family: "Inter",
  fonts: [{ src: inter }, { src: bold, fontWeight: 700 }],
});
const green = "#183c34";
const accent = "#b26b28";
const muted = "#52655f";
const line = "#dce5e1";
const severityColor: Record<string, string> = {
  Crítica: "#932d47",
  Alta: "#af4524",
  Média: "#936211",
  Baixa: "#286650",
  Informativa: "#35587a",
};
const styles = StyleSheet.create({
  page: {
    fontFamily: "Inter",
    fontSize: 10,
    color: "#253b35",
    paddingHorizontal: 46,
    paddingTop: 60,
    paddingBottom: 62,
  },
  masthead: {
    backgroundColor: green,
    color: "#ffffff",
    paddingHorizontal: 46,
    paddingVertical: 36,
    borderBottomWidth: 4,
    borderBottomColor: "#e7b46e",
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  eyebrow: { fontSize: 8, fontWeight: 700, letterSpacing: 1.1, color: muted },
  title: { fontWeight: 700, fontSize: 30, lineHeight: 1.25, marginTop: 10 },
  metadata: {
    marginHorizontal: 46,
    marginTop: 24,
    flexDirection: "row",
    flexWrap: "wrap",
  },
  datum: {
    width: "50%",
    paddingVertical: 10,
    paddingRight: 12,
    borderBottomWidth: 0.7,
    borderBottomColor: line,
  },
  contents: { marginTop: 26, marginHorizontal: 46 },
  link: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  frame: {
    position: "absolute",
    left: 46,
    right: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: 8,
    color: muted,
    borderColor: line,
  },
  section: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 11,
    gap: 10,
  },
  number: { fontSize: 10, color: accent, fontWeight: 700 },
  heading: { fontSize: 16, lineHeight: 1.25, fontWeight: 700, color: green },
  body: { fontSize: 10, lineHeight: 1.55, marginBottom: 7 },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.6,
    borderBottomColor: line,
  },
  finding: {
    borderLeftWidth: 3,
    padding: 11,
    marginTop: 7,
    marginBottom: 9,
    backgroundColor: "#f2f6f4",
  },
});
function Falcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size * 0.74} viewBox="14 31 104 77">
      <Path
        fill={color}
        d="M15 32h55l24 15h14l9 15-17-2-19 11-20 26-18 9 12-30 23-19-29 11-23-16h33L15 32Z"
      />
      <Path fill={green} d="m85 48 13 5-8 3Z" />
    </Svg>
  );
}
function Cover({ report }: { report: Report }) {
  return (
    <Page
      size="A4"
      style={{
        fontFamily: "Inter",
        fontSize: 10,
        color: green,
        paddingBottom: 32,
      }}
    >
      <View style={styles.masthead}>
        <View style={{ position: "absolute", right: 18, top: 16 }}>
          <Falcon size={268} color="#244a41" />
        </View>
        <View style={styles.brand}>
          <Falcon size={27} color="#ffca80" />
          <Text style={{ fontWeight: 700, fontSize: 15 }}>FalconOps</Text>
        </View>
        <Text style={[styles.eyebrow, { color: "#ffca80", marginTop: 78 }]}>
          RELATÓRIO DE SEGURANÇA
        </Text>
        <Text style={styles.title}>{report.title}</Text>
      </View>
      <View style={styles.metadata}>
        {metadata(report).map(([label, value]) => (
          <View key={label} style={styles.datum}>
            <Text style={styles.eyebrow}>
              {label.toLocaleUpperCase("pt-BR")}
            </Text>
            <Text style={{ fontSize: 11, lineHeight: 1.4, marginTop: 4 }}>
              {value}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.contents} wrap={false}>
        <Text style={[styles.heading, { marginBottom: 9 }]}>Sumário</Text>
        {report.blocks.map(
          (block) =>
            block.kind === "heading" && (
              <View key={block.number} style={styles.link}>
                <Text style={[styles.number, { width: 28 }]}>
                  {block.number}
                </Text>
                <Link
                  src={"#section-" + block.number}
                  style={{ color: green, textDecoration: "none", fontSize: 11 }}
                >
                  {block.text}
                </Link>
              </View>
            ),
        )}
      </View>
    </Page>
  );
}
function Frame({ report }: { report: Report }) {
  return (
    <>
      <View
        fixed
        style={[
          styles.frame,
          { top: 25, borderBottomWidth: 1, paddingBottom: 9 },
        ]}
      >
        <Text style={{ fontWeight: 700, fontSize: 10, color: green }}>
          FalconOps
        </Text>
        <Text style={{ maxWidth: 360, maxLines: 1 }}>{report.client}</Text>
      </View>
      <View
        fixed
        style={[styles.frame, { bottom: 24, borderTopWidth: 1, paddingTop: 9 }]}
      >
        <Text style={{ maxWidth: 360, maxLines: 1 }}>
          {report.classification}
        </Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            "Página " + pageNumber + " / " + totalPages
          }
        />
      </View>
    </>
  );
}

async function prepareImage(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Falha ao preparar a imagem.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const scale = Math.min(1, 490 / canvas.width, 535 / canvas.height);
    return {
      src: canvas.toDataURL("image/png"),
      width: canvas.width * scale,
      height: canvas.height * scale,
    };
  } finally {
    bitmap.close();
  }
}

export async function generatePdf(
  report: Report,
  read: (e: Evidence) => Promise<Blob>,
) {
  const images = new Map<string, Awaited<ReturnType<typeof prepareImage>>>();
  for (const block of report.blocks) {
    if (block.kind !== "attachment") continue;
    const evidence = block.evidence;
    const blob = await verifiedAttachment(evidence, await read(evidence));
    if (evidence.mime.startsWith("image/")) {
      images.set(evidence.id, await prepareImage(blob));
    }
  }
  return pdf(
    <Document title={report.title} author={report.author} language="pt-BR">
      <Cover report={report} />
      <Page size="A4" style={styles.page}>
        <Frame report={report} />
        {report.blocks.map((block, index) => {
          switch (block.kind) {
            case "heading": {
              const next = report.blocks[index + 1];
              const space =
                next?.kind === "attachment"
                  ? (images.get(next.evidence.id)?.height ?? 20) + 60
                  : next?.kind === "finding"
                    ? 125
                    : 62;
              return (
                <View
                  key={index}
                  id={"section-" + block.number}
                  style={styles.section}
                  wrap={false}
                  break={index > 0 && next?.kind === "finding"}
                  minPresenceAhead={space}
                >
                  <Text style={styles.number}>{block.number}</Text>
                  <Text style={styles.heading}>{block.text}</Text>
                </View>
              );
            }
            case "counts":
              return (
                <View
                  key={index}
                  wrap={false}
                  style={{ flexDirection: "row", gap: 6, marginVertical: 7 }}
                >
                  {block.values.map(({ label, count }) => (
                    <View
                      key={label}
                      style={{
                        flex: 1,
                        padding: 9,
                        backgroundColor: "#f4f6f5",
                        borderTopWidth: 2,
                        borderTopColor: severityColor[label],
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 17,
                          fontWeight: 700,
                          color: severityColor[label],
                        }}
                      >
                        {count}
                      </Text>
                      <Text style={{ marginTop: 4, fontSize: 9 }}>{label}</Text>
                    </View>
                  ))}
                </View>
              );
            case "row":
              return (
                <View
                  key={index}
                  wrap={block.cells.some((cell) => cell.length > 350)}
                  style={[
                    styles.row,
                    {
                      backgroundColor: block.header
                        ? green
                        : index % 2
                          ? "#f4f7f6"
                          : "#ffffff",
                    },
                  ]}
                >
                  {block.cells.map((cell, i) => (
                    <Text
                      key={i}
                      style={{
                        width: i === 0 ? "52%" : "24%",
                        padding: 8,
                        fontSize: 9,
                        lineHeight: 1.4,
                        fontWeight: block.header || i === 1 ? 700 : 400,
                        color: block.header
                          ? "#ffffff"
                          : i === 1
                            ? severityColor[cell]
                            : green,
                      }}
                    >
                      {cell}
                    </Text>
                  ))}
                </View>
              );
            case "finding":
              return (
                <View
                  key={index}
                  wrap={block.text.length > 600}
                  minPresenceAhead={40}
                  style={[
                    styles.finding,
                    { borderLeftColor: severityColor[block.severity] },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      lineHeight: 1.3,
                      color: green,
                    }}
                  >
                    {block.text}
                  </Text>
                  <Text style={{ fontSize: 9, marginTop: 5 }}>
                    <Text
                      style={{
                        fontWeight: 700,
                        color: severityColor[block.severity],
                      }}
                    >
                      {block.severity}
                    </Text>{" "}
                    · {block.status}
                  </Text>
                </View>
              );
            case "text":
              if (!block.label)
                return (
                  <Text key={index} style={styles.body} orphans={2} widows={2}>
                    {block.text}
                  </Text>
                );
              return (
                <View
                  key={index}
                  style={{ flexDirection: "row", marginTop: 3 }}
                  wrap={
                    block.text.length > 320 ||
                    block.text.split("\n").length > 12
                  }
                >
                  <Text
                    style={{
                      width: 112,
                      paddingRight: 10,
                      fontWeight: 700,
                      color: green,
                      fontSize: 9,
                      lineHeight: 1.65,
                    }}
                  >
                    {block.label}
                  </Text>
                  <Text
                    style={[styles.body, { flex: 1 }]}
                    orphans={2}
                    widows={2}
                  >
                    {block.text}
                  </Text>
                </View>
              );
            case "attachment": {
              const image = images.get(block.evidence.id);
              return (
                <View key={index} wrap={false} style={{ marginVertical: 8 }}>
                  {image && (
                    <Image
                      src={image.src}
                      style={{
                        width: image.width,
                        height: image.height,
                        alignSelf: "center",
                      }}
                    />
                  )}
                  <Text
                    style={{
                      backgroundColor: "#f2f6f4",
                      padding: 9,
                      fontSize: 9,
                      lineHeight: 1.4,
                      color: green,
                    }}
                  >
                    {block.text}
                  </Text>
                  {!image && (
                    <Text>{block.evidence.name ?? block.evidence.file}</Text>
                  )}
                </View>
              );
            }
          }
        })}
      </Page>
    </Document>,
  ).toBlob();
}
