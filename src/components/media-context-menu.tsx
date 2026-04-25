import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useDownloadMedia } from "@/lib/hooks";
import { toast } from "sonner";

export function MediaWithMenu({
  url,
  mediaType,
  children,
}: {
  url: string;
  mediaType: "image" | "video";
  children: React.ReactNode;
}) {
  const downloadMutation = useDownloadMedia();

  const handleSave = () => {
    downloadMutation.mutate(
      { url, mediaType },
      {
        onSuccess: () => toast.success("已保存到输出文件夹"),
        onError: (err) => toast.error(`保存失败: ${err}`),
      },
    );
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger className="select-none">
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem
          disabled={downloadMutation.isPending}
          onSelect={handleSave}
        >
          {downloadMutation.isPending ? "保存中..." : "保存到输出文件夹"}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => window.open(url, "_blank")}>
          在浏览器中打开
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
