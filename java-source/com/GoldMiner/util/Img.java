package com.GoldMiner.util;

import javax.swing.*;
import java.awt.*;
import java.io.IOException;

/**
 * 图像类
 */
public class Img {

    // 背景图片
    public static ImageIcon bg;
    public static ImageIcon man;
    public static Image hook;
    public static Image logo;
    public static ImageIcon loginbg;
    public static ImageIcon gold2;
    public static ImageIcon gold1;
    public static ImageIcon gold3;
    public static ImageIcon stone;

    static {
        try {
            bg = loadImageIcon("/com/GoldMiner/image/bkg.png");
            man = loadImageIcon("/com/GoldMiner/image/man.png");
            hook = loadImageIcon("/com/GoldMiner/image/claw.png").getImage();
            logo = loadImageIcon("/com/GoldMiner/image/logo.png").getImage();
            loginbg = loadImageIcon("/com/GoldMiner/image/login.jpg");
            gold2 = loadImageIcon("/com/GoldMiner/image/gold2.gif");
            gold1 = loadImageIcon("/com/GoldMiner/image/gold1.gif");
            gold3 = loadImageIcon("/com/GoldMiner/image/gold3.gif");
            stone = loadImageIcon("/com/GoldMiner/image/stone.png");
        } catch (IOException e) {
            System.err.println("图片加载失败: " + e.getMessage());
        }
    }

    private static ImageIcon loadImageIcon(String path) throws IOException {
        java.net.URL imgURL = Img.class.getResource(path);
        if (imgURL != null) {
            return new ImageIcon(imgURL);
        } else {
            throw new IOException("文件不存在: " + path);
        }
    }

    public Img() {
        JLabel BACKGROUD1 = new JLabel(new ImageIcon("image/bg1.png"));
    }
}