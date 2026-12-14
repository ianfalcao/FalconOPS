/// <reference types="vite/client" />
import {
  Document,
  Font,
  Image,
  Page,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import inter from "@fontsource/inter/files/inter-latin-400-normal.woff?url";
import bold from "@fontsource/inter/files/inter-latin-700-normal.woff?url";
import { verifiedAttachment, type Report } from "./engine";
import type { Evidence } from "../evidence/model";

Font.register({
  family: "Inter",
  fonts: [{ src: inter }, { src: bold, fontWeight: 700 }],
});
const green = "#254437";
const pageStyle = {
  fontFamily: "Inter",
  fontSize: 10,
  lineHeight: 1.5,
  padding: 48,
  paddingVertical: 65,
  color: "#242f28",
};
const heading = {
  fontWeight: 700,
  color: green,
  fontSize: 16,
  marginTop: 14,
  marginBottom: 6,
};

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
  const contents = report.blocks.filter((block) => block.kind === "heading");
  return pdf(
    <Document title={report.title} author={report.author}>
      <Page size="A4" style={pageStyle}>
        <View
          fixed
          style={{
            position: "absolute",
            top: 24,
            left: 48,
            right: 48,
            fontSize: 9,
            color: green,
          }}
        >
          <Text>FalconOps · {report.client}</Text>
        </View>
        <Text
          fixed
          style={{
            position: "absolute",
            bottom: 26,
            left: 48,
            right: 48,
            fontSize: 9,
            color: green,
          }}
          render={({ pageNumber, totalPages }) =>
            report.classification +
            "    ·    " +
            pageNumber +
            " / " +
            totalPages
          }
        />
        <Text style={{ ...heading, marginTop: 100, fontSize: 30 }}>
          {report.title}
        </Text>
        <Text>
          {[
            report.client,
            report.type,
            report.period,
            report.author,
            report.date,
            report.classification,
          ]
            .filter(Boolean)
            .join("\n")}
        </Text>
        <Text style={heading}>Sumário</Text>
        {contents.map(
          (block, index) =>
            block.kind === "heading" && <Text key={index}>{block.text}</Text>,
        )}
        <View break>
          {report.blocks.map((block, index) => {
            if (block.kind === "row")
              return (
                <View
                  key={index}
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    backgroundColor: block.header ? "#dfeae3" : "#f4f6f4",
                    marginBottom: 2,
                  }}
                >
                  {block.cells.map((cell, i) => (
                    <Text
                      key={i}
                      style={{
                        padding: 5,
                        width: i === 0 ? "52%" : "24%",
                        fontWeight: block.header ? 700 : 400,
                      }}
                    >
                      {cell}
                    </Text>
                  ))}
                </View>
              );
            if (block.kind === "attachment") {
              const image = images.get(block.evidence.id);
              return (
                <View key={index} wrap={false} style={{ marginVertical: 10 }}>
                  {image && (
                    <Image
                      src={image.src}
                      style={{ width: image.width, height: image.height }}
                    />
                  )}
                  <Text style={{ marginTop: 5, color: green }}>
                    {block.text}
                  </Text>
                  {!image && (
                    <Text>{block.evidence.name ?? block.evidence.file}</Text>
                  )}
                </View>
              );
            }
            if (block.kind === "text")
              return (
                <Text key={index} style={{ marginBottom: 6 }}>
                  {block.text}
                </Text>
              );
            return (
              <Text
                key={index}
                minPresenceAhead={35}
                style={{
                  ...heading,
                  fontSize: block.kind === "heading" ? 16 : 13,
                }}
              >
                {block.text}
              </Text>
            );
          })}
        </View>
      </Page>
    </Document>,
  ).toBlob();
}
